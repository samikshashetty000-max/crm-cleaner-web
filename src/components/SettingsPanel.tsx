import { FIELD_LABELS, FIELDS, type Field, type Options } from '../lib/pipeline'

const COUNTRY_CODES = [
  { code: '1', label: 'US / Canada (+1)' },
  { code: '44', label: 'United Kingdom (+44)' },
  { code: '91', label: 'India (+91)' },
  { code: '61', label: 'Australia (+61)' },
  { code: '49', label: 'Germany (+49)' },
  { code: '971', label: 'UAE (+971)' },
  { code: '65', label: 'Singapore (+65)' },
]

interface Props {
  options: Options
  onChange: (options: Options) => void
  missingFields: Field[]
}

export function SettingsPanel({ options, onChange, missingFields }: Props) {
  const toggle = (field: Field) => {
    const required = options.required.includes(field)
      ? options.required.filter((f) => f !== field)
      : FIELDS.filter((f) => f === field || options.required.includes(f))
    onChange({ ...options, required })
  }
  const missingRequired = options.required.filter((f) => missingFields.includes(f))

  return (
    <details className="settings">
      <summary>Cleaning rules</summary>
      <div className="settings-body">
        <label className="field">
          <span>Default phone country</span>
          <select
            value={options.defaultCountryCode}
            onChange={(e) => onChange({ ...options, defaultCountryCode: e.target.value })}
          >
            {COUNTRY_CODES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
          <small className="muted">Used when a number has no country code and the row's country is unknown.</small>
        </label>
        <fieldset className="field">
          <legend>Required fields</legend>
          <div className="checks">
            {FIELDS.map((f) => (
              <label key={f} className="check">
                <input type="checkbox" checked={options.required.includes(f)} onChange={() => toggle(f)} />
                {FIELD_LABELS[f]}
              </label>
            ))}
          </div>
          <small className="muted">Every contact also needs a valid email or phone.</small>
        </fieldset>
      </div>
      {missingRequired.length > 0 && (
        <p className="warning" role="status">
          Your file has no column for {missingRequired.map((f) => FIELD_LABELS[f]).join(', ')}, so every row fails that
          rule. Untick it or check the column mapping.
        </p>
      )}
    </details>
  )
}
