import type { ColumnMapping } from '../lib/csv'
import { FIELD_LABELS, isField } from '../lib/pipeline'

export function ColumnsView({ headers }: { headers: ColumnMapping[] }) {
  return (
    <div>
      <p className="muted">
        Headers are matched case-insensitively against common CRM export names. Unrecognised columns are kept in the
        rejected-rows file but left out of the clean output.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Column in your file</th>
              <th scope="col">Mapped to</th>
            </tr>
          </thead>
          <tbody>
            {headers.map((h, i) => (
              <tr key={`${h.original}-${i}`}>
                <td>
                  <code>{h.original || '(blank)'}</code>
                </td>
                <td>
                  {isField(h.canonical) ? (
                    <span className="badge good">{FIELD_LABELS[h.canonical]}</span>
                  ) : (
                    <span className="badge muted-badge">Ignored</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
