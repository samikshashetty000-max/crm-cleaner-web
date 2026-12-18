import type { Report } from '../lib/pipeline'

export function StatCards({ report }: { report: Report }) {
  const pct = (v: number) => (report.rows_in ? Math.round((v / report.rows_in) * 100) : 0)
  const stats = [
    { label: 'Rows in', value: report.rows_in, note: 'from your file' },
    { label: 'Valid', value: report.rows_valid, note: `${pct(report.rows_valid)}% passed checks`, tone: 'good' },
    { label: 'Rejected', value: report.rows_rejected, note: 'need a fix', tone: report.rows_rejected ? 'bad' : undefined },
    { label: 'Duplicates merged', value: report.duplicates_merged, note: 'rows folded in', tone: 'info' },
    { label: 'Rows out', value: report.rows_out, note: 'ready to import', tone: 'accent' },
  ]
  return (
    <dl className="stats">
      {stats.map((s) => (
        <div key={s.label} className={`stat ${s.tone ?? ''}`}>
          <dt>{s.label}</dt>
          <dd>
            <span className="stat-value">{s.value.toLocaleString()}</span>
            <span className="stat-note">{s.note}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
}
