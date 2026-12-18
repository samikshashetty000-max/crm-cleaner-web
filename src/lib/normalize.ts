/**
 * Field-level normalisation helpers.
 *
 * A TypeScript port of `crm_cleaner.normalize` from the companion Python CLI
 * (github.com/samikshashetty000-max/crm-data-cleaner), so the browser and the
 * command line clean data the same way. Each function takes a raw cell and
 * returns a cleaned string, or "" when the value is empty or can't be salvaged.
 */

const EMAIL_RE = /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/
const WS_RE = /\s+/g

/** Common typos seen in hand-typed CRM data. */
export const DOMAIN_FIXES: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'hotmial.com': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'yaho.com': 'yahoo.com',
}

const NAME_PARTICLES = new Set(['van', 'von', 'der', 'de', 'da', 'di', 'la', 'le'])

/** Trim, collapse inner whitespace and normalise Unicode (NFC). */
export function cleanText(value: string | null | undefined): string {
  if (value == null) return ''
  return String(value).normalize('NFC').replace(WS_RE, ' ').trim()
}

const isAllUpper = (s: string) => s === s.toUpperCase() && s !== s.toLowerCase()
const isAllLower = (s: string) => s === s.toLowerCase() && s !== s.toUpperCase()
const capitalise = (s: string) => s.slice(0, 1).toUpperCase() + s.slice(1)

/** Title-case a name while keeping particles like O'Brien, McKay, van der. */
export function normalizeName(value: string | null | undefined): string {
  const text = cleanText(value)
  if (!text) return ''
  // Mixed case: assume the user typed it deliberately (e.g. "DeShawn").
  if (!isAllUpper(text) && !isAllLower(text)) return text

  const parts = text
    .toLowerCase()
    .split(' ')
    .map((word) => {
      if (NAME_PARTICLES.has(word)) return word
      let w = word.split('-').map(capitalise).join('-')
      if (w.startsWith("O'") && w.length > 2) w = "O'" + w[2].toUpperCase() + w.slice(3)
      else if (w.startsWith('Mc') && w.length > 2) w = 'Mc' + w[2].toUpperCase() + w.slice(3)
      return w
    })
  if (parts.length) parts[0] = capitalise(parts[0])
  return parts.join(' ')
}

/** Lower-case, trim, fix common domain typos. Returns "" if invalid. */
export function normalizeEmail(value: string | null | undefined): string {
  let text = cleanText(value).toLowerCase()
  if (text.startsWith('mailto:')) text = text.slice('mailto:'.length)
  text = text.replace(/^[<>]+|[<>]+$/g, '').replaceAll(' ', '')
  if (!text || !text.includes('@')) return ''
  const at = text.lastIndexOf('@')
  const local = text.slice(0, at)
  const rawDomain = text.slice(at + 1)
  const domain = DOMAIN_FIXES[rawDomain] ?? rawDomain
  const email = `${local}@${domain}`
  return EMAIL_RE.test(email) ? email : ''
}

/**
 * Return a phone number in E.164 form (`+<country><number>`), or "".
 *
 * Handles spaces, dots, dashes and brackets; the `00` international prefix;
 * extensions (`x123`, `ext. 123`), which are dropped; national numbers with a
 * leading trunk `0`; and 10-digit numbers without a country code.
 */
export function normalizePhone(value: string | null | undefined, defaultCountryCode = '1'): string {
  let text = cleanText(value)
  if (!text) return ''
  text = text.replace(/\s*(?:ext\.?|x|#)\s*\d+$/i, '')
  let hasPlus = text.startsWith('+')
  let digits = text.replace(/\D/g, '')
  if (!digits) return ''
  if (!hasPlus && digits.startsWith('00')) {
    digits = digits.slice(2)
    hasPlus = true
  }
  if (!hasPlus) {
    if (digits.startsWith('0')) {
      digits = defaultCountryCode + digits.replace(/^0+/, '')
    } else if (digits.length === 10) {
      digits = defaultCountryCode + digits
    } else if (!(digits.length === 11 && digits.startsWith(defaultCountryCode))) {
      return ''
    }
  }
  // E.164 allows at most 15 digits; anything under 8 is not a real number.
  if (digits.length < 8 || digits.length > 15) return ''
  return '+' + digits
}

const COUNTRY_ALIASES: Record<string, string> = {
  us: 'US',
  usa: 'US',
  'united states': 'US',
  'united states of america': 'US',
  america: 'US',
  uk: 'GB',
  gb: 'GB',
  'united kingdom': 'GB',
  'great britain': 'GB',
  england: 'GB',
  in: 'IN',
  ind: 'IN',
  india: 'IN',
  ca: 'CA',
  canada: 'CA',
  au: 'AU',
  australia: 'AU',
  de: 'DE',
  germany: 'DE',
  deutschland: 'DE',
  ae: 'AE',
  uae: 'AE',
  'united arab emirates': 'AE',
  sg: 'SG',
  singapore: 'SG',
}

/** Map common country spellings to ISO 3166-1 alpha-2 codes. */
export function normalizeCountry(value: string | null | undefined): string {
  const text = cleanText(value)
  if (!text) return ''
  const key = text.toLowerCase().replaceAll('.', '')
  return COUNTRY_ALIASES[key] ?? (text.length === 2 ? text.toUpperCase() : text)
}

export const COUNTRY_DIAL_CODES: Record<string, string> = {
  US: '1',
  CA: '1',
  GB: '44',
  IN: '91',
  AU: '61',
  DE: '49',
  AE: '971',
  SG: '65',
}
