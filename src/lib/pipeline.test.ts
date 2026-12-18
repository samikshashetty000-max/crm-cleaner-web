import { describe, expect, it } from 'vitest'
import sample from '../data/contacts_raw.csv?raw'
import { parseCsv } from './csv'
import { canonicalHeader, groupDuplicates, mergeGroup, run, validateRow, cleanRow, type Contact } from './pipeline'

const row = (kw: Partial<Contact>): Contact => ({
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  company: '',
  country: '',
  updated_at: '',
  ...kw,
})

describe('canonicalHeader', () => {
  it.each([
    ['E-mail', 'email'],
    ['emailaddress1', 'email'],
    ['First Name', 'first_name'],
    ['Modified On', 'updated_at'],
    ['address1_country', 'country'],
    ['Lead Source', 'lead_source'],
  ])('%s -> %s', (raw, expected) => expect(canonicalHeader(raw)).toBe(expected))
})

describe('groupDuplicates', () => {
  it('groups by email', () => {
    const rows = [row({ email: 'a@example.com' }), row({ email: 'b@example.com' }), row({ email: 'a@example.com' })]
    expect(groupDuplicates(rows)).toEqual([[0, 2], [1]])
  })

  it('needs the same last name for a phone match', () => {
    const rows = [
      row({ last_name: 'Chen', phone: '+14155550132' }),
      row({ last_name: 'Chen', phone: '+14155550132' }),
      row({ last_name: 'Patel', phone: '+14155550132' }),
    ]
    expect(groupDuplicates(rows)).toEqual([[0, 1], [2]])
  })

  it('matches transitively', () => {
    const rows = [
      row({ last_name: 'Chen', email: 'a@example.com' }),
      row({ last_name: 'Chen', email: 'a@example.com', phone: '+14155550132' }),
      row({ last_name: 'Chen', phone: '+14155550132' }),
    ]
    expect(groupDuplicates(rows)).toEqual([[0, 1, 2]])
  })
})

describe('mergeGroup', () => {
  it('prefers the newest row and fills gaps from older ones', () => {
    const old = row({ first_name: 'Ava', email: 'a@example.com', phone: '+14155550132', company: 'Contoso', updated_at: '2026-01-01' })
    const recent = row({ first_name: 'Ava', email: 'a@example.com', company: 'Contoso Ltd', updated_at: '2026-06-01' })
    const merged = mergeGroup([old, recent], [10, 11])
    expect(merged.row.company).toBe('Contoso Ltd')
    expect(merged.row.phone).toBe('+14155550132')
    expect(merged.row.updated_at).toBe('2026-06-01')
    expect(merged.survivor).toBe(11)
    expect(merged.origin.phone).toBe(10)
    expect(merged.origin.company).toBe(11)
  })

  it('breaks date ties by completeness', () => {
    const sparse = row({ email: 'a@example.com', updated_at: '2026-01-01' })
    const full = row({ email: 'a@example.com', first_name: 'Ava', last_name: 'Chen', updated_at: '2026-01-01' })
    expect(mergeGroup([sparse, full], [2, 3]).survivor).toBe(3)
  })
})

describe('validateRow', () => {
  it('reports invalid contact details instead of dropping them silently', () => {
    const raw = { first_name: 'Bad', last_name: 'Email', email: 'bad@@example', phone: '' }
    expect(validateRow(cleanRow(raw), raw).errors).toEqual(["invalid email: 'bad@@example'"])
  })

  it('needs at least one contact method', () => {
    const raw = { first_name: 'No', last_name: 'Contact' }
    expect(validateRow(cleanRow(raw), raw).errors).toEqual(['no contact method (email or phone)'])
  })

  it('warns when an email was rewritten', () => {
    const raw = { first_name: 'A', last_name: 'B', email: 'a@gmial.com' }
    expect(validateRow(cleanRow(raw), raw).warnings).toEqual(["email changed: 'a@gmial.com' -> 'a@gmail.com'"])
  })

  it('respects custom required fields', () => {
    const raw = { first_name: 'A', last_name: 'B', email: 'a@example.com' }
    expect(validateRow(cleanRow(raw), raw, ['company']).errors).toEqual(["missing required field 'company'"])
  })
})

describe('run on the sample file', () => {
  const parsed = parseCsv(sample)
  const result = run(parsed.rows)

  it('matches the Python CLI summary exactly', () => {
    // From `crm-clean sample_data/contacts_raw.csv` in crm-data-cleaner.
    expect(result.report).toEqual({ rows_in: 73, rows_valid: 69, rows_rejected: 4, duplicates_merged: 8, rows_out: 61 })
  })

  it('rejects the same rows as the Python CLI', () => {
    expect(result.rejected.map((r) => [r.rowNumber, r.errors.join('; ')])).toEqual([
      [36, "invalid email: 'bad.email@@example'"],
      [40, "missing required field 'first_name'"],
      [41, 'no contact method (email or phone)'],
      [60, "invalid phone: '12345'"],
    ])
  })

  it('normalises the first contact like the Python CLI', () => {
    expect(result.clean[0].row).toEqual({
      first_name: 'Liam',
      last_name: 'Murphy',
      email: 'liam.murphy48@example.com',
      phone: '+12485550148',
      company: 'Wide World Importers',
      country: 'US',
      updated_at: '2026-10-27',
    })
  })

  it('tracks source rows for every merged record', () => {
    expect(result.duplicates).toHaveLength(8)
    for (const group of result.duplicates) {
      expect(group.rowNumbers).toContain(group.survivor)
    }
  })
})
