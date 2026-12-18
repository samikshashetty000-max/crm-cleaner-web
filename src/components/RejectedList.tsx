import type { Result } from '../lib/pipeline'

export function RejectedList({ result }: { result: Result }) {
  if (!result.rejected.length) {
    return <p className="empty">Nothing rejected. Every row passed validation.</p>
  }
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">Row</th>
            <th scope="col">Name</th>
            <th scope="col">Email</th>
            <th scope="col">Phone</th>
            <th scope="col">Why it was rejected</th>
          </tr>
        </thead>
        <tbody>
          {result.rejected.map((r) => (
            <tr key={r.rowNumber}>
              <td className="num">{r.rowNumber}</td>
              <td>{[r.raw.first_name, r.raw.last_name].filter((v) => v?.trim()).join(' ') || <em className="muted">none</em>}</td>
              <td>{r.raw.email || <em className="muted">none</em>}</td>
              <td>{r.raw.phone || <em className="muted">none</em>}</td>
              <td>
                <ul className="reasons">
                  {r.errors.map((e) => (
                    <li key={e} className="badge bad">
                      {e}
                    </li>
                  ))}
                </ul>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
