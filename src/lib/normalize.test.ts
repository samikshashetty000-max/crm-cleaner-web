import { describe, expect, it } from 'vitest'
import { cleanText, normalizeCountry, normalizeEmail, normalizeName, normalizePhone } from './normalize'

// Cases mirror tests/test_normalize.py in the Python CLI so both stay in step.
describe('normalizeEmail', () => {
  it.each([
    ['  Jane.Doe@Example.COM ', 'jane.doe@example.com'],
    ['mailto:jane@example.com', 'jane@example.com'],
    ['<jane@example.com>', 'jane@example.com'],
    ['jane@gmial.com', 'jane@gmail.com'],
    ["o'neil+crm@example.co.uk", "o'neil+crm@example.co.uk"],
    ['bad@@example', ''],
    ['no-at-sign.example.com', ''],
    ['', ''],
    [null, ''],
  ])('%j -> %j', (raw, expected) => {
    expect(normalizeEmail(raw)).toBe(expected)
  })
})

describe('normalizePhone', () => {
  it.each([
    ['(415) 555-0132', '1', '+14155550132'],
    ['415.555.0132', '1', '+14155550132'],
    ['1-415-555-0132', '1', '+14155550132'],
    ['+1 415 555 0132 x42', '1', '+14155550132'],
    ['415-555-0132 ext. 7', '1', '+14155550132'],
    ['07700 900123', '44', '+447700900123'],
    ['0044 7700 900123', '44', '+447700900123'],
    ['+91 98765 43210', '91', '+919876543210'],
    ['12345', '1', ''],
    ['not a phone', '1', ''],
    ['', '1', ''],
  ])('%j (cc %s) -> %j', (raw, cc, expected) => {
    expect(normalizePhone(raw, cc)).toBe(expected)
  })
})

describe('normalizeName', () => {
  it.each([
    ['JOHN', 'John'],
    ['  mary   jane ', 'Mary Jane'],
    ["o'brien", "O'Brien"],
    ['MCKAY', 'McKay'],
    ['ANNE-MARIE', 'Anne-Marie'],
    ['VAN DER BERG', 'Van der Berg'],
    ['DeShawn', 'DeShawn'],
  ])('%j -> %j', (raw, expected) => {
    expect(normalizeName(raw)).toBe(expected)
  })
})

describe('normalizeCountry', () => {
  it.each([
    ['U.S.', 'US'],
    ['united kingdom', 'GB'],
    ['India', 'IN'],
    ['fr', 'FR'],
    ['Narnia', 'Narnia'],
    ['', ''],
  ])('%j -> %j', (raw, expected) => {
    expect(normalizeCountry(raw)).toBe(expected)
  })
})

describe('cleanText', () => {
  it('collapses whitespace and normalises Unicode to NFC', () => {
    expect(cleanText('  Jose\u0301   Ramos ')).toBe('Jos\u00e9 Ramos')
  })
})
