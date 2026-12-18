/**
 * End-to-end cleaning pipeline: map headers -> normalise -> validate -> dedupe.
 *
 * Mirrors `crm_cleaner.pipeline`, `validate` and `dedupe` from the Python CLI,
 * and adds provenance (which source row every output value came from) so the
 * UI can explain each change.
 */
import * as n from './normalize'

export const FIELDS = ['first_name', 'last_name', 'email', 'phone', 'company', 'country', 'updated_at'] as const
export type Field = (typeof FIELDS)[number]
export type Contact = Record<Field, string>
export type RawRow = Record<string, string>

export const FIELD_LABELS: Record<Field, string> = {
  first_name: 'First name',
  last_name: 'Last name',
  email: 'Email',
  phone: 'Phone',
  company: 'Company',
  country: 'Country',
  updated_at: 'Updated',
}

/** Header spellings seen in CRM exports (Dynamics 365, Salesforce, HubSpot, Excel). */
export const HEADER_ALIASES: Record<Field, string[]> = {
  first_name: ['first name', 'firstname', 'given name', 'fname'],
  last_name: ['last name', 'lastname', 'surname', 'family name', 'lname'],
  email: ['email', 'e-mail', 'email address', 'emailaddress1', 'primary email'],
  phone: ['phone', 'phone number', 'mobile', 'mobilephone', 'telephone1', 'business phone'],
  company: ['company', 'company name', 'account', 'account name', 'organisation', 'organization'],
  country: ['country', 'country/region', 'address1_country'],
  updated_at: ['updated_at', 'modified on', 'modifiedon', 'last modified', 'updated'],
}

export function canonicalHeader(name: string): string {
  const key = n.cleanText(name).toLowerCase().replaceAll('_', ' ')
  for (const field of FIELDS) {
    if (key === field.replaceAll('_', ' ') || HEADER_ALIASES[field].some((a) => a.replaceAll('_', ' ') === key)) return field
  }
  return n.cleanText(name).toLowerCase().replaceAll(' ', '_')
}

export const isField = (name: string): name is Field => (FIELDS as readonly string[]).includes(name)

export interface Options {
  /** Fields that must be non-empty for a row to be accepted. */
  required: Field[]
  /** Dial code used when a phone has no country code and the row has no known country. */
  defaultCountryCode: string
}

export const DEFAULT_OPTIONS: Options = { required: ['first_name', 'last_name'], defaultCountryCode: '1' }

export function cleanRow(raw: RawRow, defaultCountryCode = '1'): Contact {
  const country = n.normalizeCountry(raw.country)
  const dial = n.COUNTRY_DIAL_CODES[country] ?? defaultCountryCode
  return {
    first_name: n.normalizeName(raw.first_name),
    last_name: n.normalizeName(raw.last_name),
    email: n.normalizeEmail(raw.email),
    phone: n.normalizePhone(raw.phone, dial),
    company: n.cleanText(raw.company),
    country,
    updated_at: n.cleanText(raw.updated_at),
  }
}

export interface Validation {
  errors: string[]
  warnings: string[]
}

/** Validate a cleaned row, using the raw row to explain what went wrong. */
export function validateRow(row: Contact, raw: RawRow, required: Field[] = DEFAULT_OPTIONS.required): Validation {
  const errors: string[] = []
  const warnings: string[] = []
  for (const field of required) {
    if (!row[field]) errors.push(`missing required field '${field}'`)
  }
  for (const field of ['email', 'phone'] as const) {
    const original = (raw[field] ?? '').trim()
    if (original && !row[field]) errors.push(`invalid ${field}: '${original}'`)
  }
  if (!row.email && !row.phone && !errors.some((e) => e.includes('invalid'))) {
    errors.push('no contact method (email or phone)')
  }
  const rawEmail = (raw.email ?? '').trim()
  if (row.email && rawEmail.toLowerCase() !== row.email) {
    warnings.push(`email changed: '${rawEmail}' -> '${row.email}'`)
  }
  return { errors, warnings }
}

class UnionFind {
  private parent: number[]
  constructor(size: number) {
    this.parent = Array.from({ length: size }, (_, i) => i)
  }
  find(i: number): number {
    while (this.parent[i] !== i) {
      this.parent[i] = this.parent[this.parent[i]]
      i = this.parent[i]
    }
    return i
  }
  union(a: number, b: number) {
    const ra = this.find(a)
    const rb = this.find(b)
    if (ra !== rb) this.parent[Math.max(ra, rb)] = Math.min(ra, rb)
  }
}

function matchKeys(row: Contact): string[] {
  const keys: string[] = []
  if (row.email) keys.push('email:' + row.email)
  if (row.phone && row.last_name) keys.push(`phone:${row.phone}|${row.last_name.toLowerCase()}`)
  return keys
}

/**
 * Group row indexes that refer to the same contact (input order kept).
 * Same normalised email, or same phone plus same last name; matching is transitive.
 */
export function groupDuplicates(rows: Contact[]): number[][] {
  const uf = new UnionFind(rows.length)
  const firstSeen = new Map<string, number>()
  rows.forEach((row, i) => {
    for (const key of matchKeys(row)) {
      const seen = firstSeen.get(key)
      if (seen === undefined) firstSeen.set(key, i)
      else uf.union(seen, i)
    }
  })
  const groups = new Map<number, number[]>()
  rows.forEach((_, i) => {
    const root = uf.find(i)
    const group = groups.get(root)
    if (group) group.push(i)
    else groups.set(root, [i])
  })
  return [...groups.values()].sort((a, b) => a[0] - b[0])
}

const completeness = (row: Contact) => FIELDS.filter((f) => row[f]).length

export interface Merged {
  row: Contact
  /** Index (within the input list) that each field's value came from. */
  origin: Record<Field, number>
  /** Index of the surviving record: newest, then most complete. */
  survivor: number
}

/**
 * Merge duplicates into one record. The survivor is the most recently updated
 * row (ISO dates sort as strings), falling back to the most complete row.
 * Empty fields on the survivor are filled from the other rows, newest first.
 */
export function mergeGroup(rows: Contact[], indexes: number[] = rows.map((_, i) => i)): Merged {
  const ordered = rows
    .map((row, k) => ({ row, index: indexes[k] }))
    .sort((a, b) => {
      if (a.row.updated_at !== b.row.updated_at) return a.row.updated_at < b.row.updated_at ? 1 : -1
      return completeness(b.row) - completeness(a.row)
    })
  const survivor = ordered[0]
  const row = { ...survivor.row }
  const origin = Object.fromEntries(FIELDS.map((f) => [f, survivor.index])) as Record<Field, number>
  for (const other of ordered.slice(1)) {
    for (const f of FIELDS) {
      if (other.row[f] && !row[f]) {
        row[f] = other.row[f]
        origin[f] = other.index
      }
    }
  }
  return { row, origin, survivor: survivor.index }
}

export interface CleanRecord {
  row: Contact
  /** CSV row number (header is row 1) that each value came from. */
  origin: Record<Field, number>
  /** All CSV row numbers merged into this record. */
  sources: number[]
  /** CSV row number of the surviving record. */
  survivor: number
}

export interface RejectedRecord {
  rowNumber: number
  raw: RawRow
  errors: string[]
}

export interface Issue {
  rowNumber: number
  errors: string[]
  warnings: string[]
}

export interface DuplicateGroup {
  rowNumbers: number[]
  survivor: number
  merged: Contact
}

export interface Report {
  rows_in: number
  rows_valid: number
  rows_rejected: number
  duplicates_merged: number
  rows_out: number
}

export interface Result {
  clean: CleanRecord[]
  rejected: RejectedRecord[]
  issues: Issue[]
  duplicates: DuplicateGroup[]
  report: Report
  /** Raw rows keyed by CSV row number, for showing original values. */
  rawByRow: Map<number, RawRow>
  /** Cleaned (pre-merge) rows keyed by CSV row number. */
  cleanByRow: Map<number, Contact>
}

/** Run the pipeline in memory on rows whose keys are already canonical headers. */
export function run(rawRows: RawRow[], options: Partial<Options> = {}): Result {
  const { required, defaultCountryCode } = { ...DEFAULT_OPTIONS, ...options }
  const valid: Contact[] = []
  const validRowNumbers: number[] = []
  const rejected: RejectedRecord[] = []
  const issues: Issue[] = []
  const rawByRow = new Map<number, RawRow>()
  const cleanByRow = new Map<number, Contact>()

  rawRows.forEach((raw, i) => {
    const rowNumber = i + 2 // row 1 is the header
    rawByRow.set(rowNumber, raw)
    const row = cleanRow(raw, defaultCountryCode)
    cleanByRow.set(rowNumber, row)
    const { errors, warnings } = validateRow(row, raw, required)
    if (errors.length || warnings.length) issues.push({ rowNumber, errors, warnings })
    if (errors.length) rejected.push({ rowNumber, raw, errors })
    else {
      valid.push(row)
      validRowNumbers.push(rowNumber)
    }
  })

  const clean: CleanRecord[] = []
  const duplicates: DuplicateGroup[] = []
  for (const group of groupDuplicates(valid)) {
    const merged = mergeGroup(
      group.map((i) => valid[i]),
      group.map((i) => validRowNumbers[i]),
    )
    const sources = group.map((i) => validRowNumbers[i])
    clean.push({ row: merged.row, origin: merged.origin, sources, survivor: merged.survivor })
    if (group.length > 1) duplicates.push({ rowNumbers: sources, survivor: merged.survivor, merged: merged.row })
  }

  return {
    clean,
    rejected,
    issues,
    duplicates,
    rawByRow,
    cleanByRow,
    report: {
      rows_in: rawRows.length,
      rows_valid: valid.length,
      rows_rejected: rejected.length,
      duplicates_merged: valid.length - clean.length,
      rows_out: clean.length,
    },
  }
}
