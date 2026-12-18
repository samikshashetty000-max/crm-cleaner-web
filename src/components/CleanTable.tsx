import { useMemo, useState } from 'react'
import { describeChange } from '../lib/changes'
import { FIELD_LABELS, FIELDS, type Field, type Result } from '../lib/pipeline'

const PAGE_SIZE = 25

type Sort = { field: Field; dir: 1 | -1 } | null

export function CleanTable({ result }: { result: Result }) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>(null)
  const [page, setPage] = useState(0)
  const [changedOnly, setChangedOnly] = useState(false)

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = result.clean
    if (q) list = list.filter((r) => FIELDS.some((f) => r.row[f].toLowerCase().includes(q)))
    if (changedOnly) list = list.filter((r) => FIELDS.some((f) => describeChange(r, f, result)))
    if (sort) {
      list = [...list].sort((a, b) => a.row[sort.field].localeCompare(b.row[sort.field]) * sort.dir)
    }
    return list
  }, [result, query, sort, changedOnly])

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const visible = rows.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)

  const sortBy = (field: Field) => {
    setSort((s) => (s?.field !== field ? { field, dir: 1 } : s.dir === 1 ? { field, dir: -1 } : null))
    setPage(0)
  }

  return (
    <div>
      <div className="table-controls">
        <input
          type="search"
          placeholder="Search contacts…"
          aria-label="Search contacts"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setPage(0)
          }}
        />
        <label className="check">
          <input
            type="checkbox"
            checked={changedOnly}
            onChange={(e) => {
              setChangedOnly(e.target.checked)
              setPage(0)
            }}
          />
          Only rows that changed
        </label>
        <span className="legend">
          <span className="swatch changed" aria-hidden="true" /> Cleaned value (hover for the original)
        </span>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {FIELDS.map((f) => (
                <th
                  key={f}
                  scope="col"
                  aria-sort={sort?.field === f ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}
                >
                  <button type="button" className="sort" onClick={() => sortBy(f)}>
                    {FIELD_LABELS[f]}
                    <span aria-hidden="true">{sort?.field === f ? (sort.dir === 1 ? ' ▲' : ' ▼') : ''}</span>
                  </button>
                </th>
              ))}
              <th scope="col">Source rows</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.sources.join('-')}>
                {FIELDS.map((f) => {
                  const change = describeChange(r, f, result)
                  return (
                    <td key={f} className={change ? 'changed' : undefined} title={change ?? undefined}>
                      {r.row[f] || <span className="muted">—</span>}
                      {change && <span className="visually-hidden"> ({change})</span>}
                    </td>
                  )
                })}
                <td className="num">
                  {r.sources.join(', ')}
                  {r.sources.length > 1 && <span className="badge info">merged</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && <p className="empty">No contacts match “{query}”.</p>}
      </div>

      <div className="pager">
        <span className="muted small">
          {rows.length ? `${current * PAGE_SIZE + 1}–${current * PAGE_SIZE + visible.length} of ${rows.length}` : '0 contacts'}
        </span>
        <div>
          <button type="button" className="button" disabled={current === 0} onClick={() => setPage(current - 1)}>
            Previous
          </button>
          <button type="button" className="button" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
            Next
          </button>
        </div>
      </div>
    </div>
  )
}
