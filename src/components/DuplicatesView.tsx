import { FIELD_LABELS, FIELDS, type Result } from '../lib/pipeline'

export function DuplicatesView({ result }: { result: Result }) {
  if (!result.duplicates.length) {
    return <p className="empty">No duplicates found.</p>
  }
  return (
    <div className="dupes">
      <p className="muted">
        Rows match on the same email, or the same phone and surname. The newest row survives and empty fields are
        filled from the others.
      </p>
      {result.duplicates.map((group) => {
        const rows = group.rowNumbers.map((n) => ({ n, row: result.cleanByRow.get(n)! }))
        return (
          <article key={group.rowNumbers.join('-')} className="dupe-card">
            <h3>
              {group.merged.first_name} {group.merged.last_name}
              <span className="muted small"> · rows {group.rowNumbers.join(', ')}</span>
            </h3>
            <div className="table-wrap">
              <table className="compact">
                <thead>
                  <tr>
                    <th scope="col">Row</th>
                    {FIELDS.map((f) => (
                      <th key={f} scope="col">
                        {FIELD_LABELS[f]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ n, row }) => (
                    <tr key={n} className={n === group.survivor ? 'survivor' : undefined}>
                      <td className="num">
                        {n}
                        {n === group.survivor && <span className="badge accent">kept</span>}
                      </td>
                      {FIELDS.map((f) => (
                        <td key={f}>{row[f] || <span className="muted">—</span>}</td>
                      ))}
                    </tr>
                  ))}
                  <tr className="merged">
                    <td>
                      <strong>Result</strong>
                    </td>
                    {FIELDS.map((f) => (
                      <td key={f}>
                        <strong>{group.merged[f]}</strong>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </article>
        )
      })}
    </div>
  )
}
