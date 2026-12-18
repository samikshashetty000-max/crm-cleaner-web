import Papa from 'papaparse'
import { canonicalHeader, FIELDS, isField, type Field, type RawRow, type Result } from './pipeline'

export interface ColumnMapping {
  original: string
  canonical: string
  /** True when the column maps to one of the fields the cleaner understands. */
  recognised: boolean
}

export interface ParsedCsv {
  headers: ColumnMapping[]
  rows: RawRow[]
  /** Required fields the file has no column for at all. */
  missingFields: Field[]
}

/** Parse CSV text, map headers to canonical names and drop fully blank lines. */
export function parseCsv(text: string): ParsedCsv {
  // Excel / Dynamics exports often start with a UTF-8 BOM.
  const clean = text.replace(/^\uFEFF/, '')
  const { data } = Papa.parse<string[]>(clean, { skipEmptyLines: 'greedy' })
  if (!data.length) return { headers: [], rows: [], missingFields: [...FIELDS] }

  const [headerRow, ...body] = data
  const headers = headerRow.map((original) => {
    const canonical = canonicalHeader(original)
    return { original, canonical, recognised: isField(canonical) }
  })
  const rows = body.map((cells) => {
    const row: RawRow = {}
    headers.forEach((h, i) => {
      row[h.canonical] = cells[i] ?? ''
    })
    return row
  })
  const present = new Set(headers.map((h) => h.canonical))
  return { headers, rows, missingFields: FIELDS.filter((f) => !present.has(f)) }
}

export function cleanCsv(result: Result): string {
  return Papa.unparse({ fields: [...FIELDS], data: result.clean.map((r) => FIELDS.map((f) => r.row[f])) })
}

export function rejectedCsv(result: Result, headers: ColumnMapping[]): string {
  const cols = headers.map((h) => h.canonical)
  return Papa.unparse({
    fields: [...cols, 'row_number', 'errors'],
    data: result.rejected.map((r) => [...cols.map((c) => r.raw[c] ?? ''), String(r.rowNumber), r.errors.join('; ')]),
  })
}

export function reportJson(result: Result): string {
  return JSON.stringify(
    {
      ...result.report,
      issues: result.issues.map((i) => ({ row: i.rowNumber, errors: i.errors, warnings: i.warnings })),
      duplicate_groups: result.duplicates.map((d) => ({ rows: d.rowNumbers, survivor: d.survivor })),
    },
    null,
    2,
  )
}

export function download(filename: string, content: string, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
