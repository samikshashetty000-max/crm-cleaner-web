import { describe, expect, it } from 'vitest'
import { cleanCsv, parseCsv, rejectedCsv, reportJson } from './csv'
import { run } from './pipeline'

describe('parseCsv', () => {
  it('strips a BOM, maps headers and skips blank lines', () => {
    const parsed = parseCsv('\uFEFFFirst Name,Surname,E-mail,Lead Source\nann,LEE,ann@example.com,Web\n\n')
    expect(parsed.headers.map((h) => [h.canonical, h.recognised])).toEqual([
      ['first_name', true],
      ['last_name', true],
      ['email', true],
      ['lead_source', false],
    ])
    expect(parsed.rows).toEqual([{ first_name: 'ann', last_name: 'LEE', email: 'ann@example.com', lead_source: 'Web' }])
    expect(parsed.missingFields).toEqual(['phone', 'company', 'country', 'updated_at'])
  })

  it('handles quoted commas and newlines', () => {
    const parsed = parseCsv('first name,last name,company,email\nA,B,"Contoso, Ltd\nEMEA",a@example.com\n')
    expect(parsed.rows[0].company).toBe('Contoso, Ltd\nEMEA')
  })

  it('returns nothing for an empty file', () => {
    expect(parseCsv('').rows).toEqual([])
  })
})

describe('exports', () => {
  const parsed = parseCsv('first name,last name,email,phone\nann,lee,ANN@example.com,\nbo,,bo@example.com,\n')
  const result = run(parsed.rows)

  it('writes the clean file with canonical columns', () => {
    expect(cleanCsv(result).split('\r\n')).toEqual([
      'first_name,last_name,email,phone,company,country,updated_at',
      'Ann,Lee,ann@example.com,,,,',
    ])
  })

  it('writes rejected rows with their reasons', () => {
    expect(rejectedCsv(result, parsed.headers).split('\r\n')[1]).toBe(
      "bo,,bo@example.com,,3,missing required field 'last_name'",
    )
  })

  it('writes a JSON report', () => {
    const report = JSON.parse(reportJson(result))
    expect(report.rows_out).toBe(1)
    expect(report.issues[0].row).toBe(3)
  })
})
