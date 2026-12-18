import { useMemo, useState } from 'react'
import sampleCsv from './data/contacts_raw.csv?raw'
import { cleanCsv, download, parseCsv, rejectedCsv, reportJson } from './lib/csv'
import { DEFAULT_OPTIONS, run, type Options } from './lib/pipeline'
import { DropZone } from './components/DropZone'
import { SettingsPanel } from './components/SettingsPanel'
import { StatCards } from './components/StatCards'
import { CleanTable } from './components/CleanTable'
import { RejectedList } from './components/RejectedList'
import { DuplicatesView } from './components/DuplicatesView'
import { ColumnsView } from './components/ColumnsView'

const REPO_URL = 'https://github.com/samikshashetty000-max/crm-cleaner-web'
const CLI_URL = 'https://github.com/samikshashetty000-max/crm-data-cleaner'

const SAMPLE = { name: 'sample_contacts.csv', text: sampleCsv }

type Tab = 'clean' | 'rejected' | 'duplicates' | 'columns'

interface Source {
  name: string
  text: string
}

export default function App() {
  // `?sample` opens the app with the sample data loaded, handy for sharing a demo link.
  const [source, setSource] = useState<Source | null>(() =>
    new URLSearchParams(window.location.search).has('sample') ? SAMPLE : null,
  )
  const [options, setOptions] = useState<Options>(DEFAULT_OPTIONS)
  const [tab, setTab] = useState<Tab>('clean')

  const parsed = useMemo(() => (source ? parseCsv(source.text) : null), [source])
  const result = useMemo(() => (parsed ? run(parsed.rows, options) : null), [parsed, options])

  const load = (next: Source) => {
    setSource(next)
    setTab('clean')
  }

  const baseName = source?.name.replace(/\.[^.]+$/, '') || 'contacts'

  const tabs: { id: Tab; label: string; count?: number }[] = result
    ? [
        { id: 'clean', label: 'Clean contacts', count: result.clean.length },
        { id: 'rejected', label: 'Rejected', count: result.rejected.length },
        { id: 'duplicates', label: 'Duplicates merged', count: result.duplicates.length },
        { id: 'columns', label: 'Column mapping', count: parsed?.headers.length },
      ]
    : []

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            ✦
          </span>
          <div>
            <h1>CRM Cleaner</h1>
            <p className="tagline">Clean, validate and dedupe contact CSVs in your browser</p>
          </div>
        </div>
        <nav className="toplinks" aria-label="Project links">
          <a href={CLI_URL} target="_blank" rel="noreferrer">
            Python CLI
          </a>
          <a href={REPO_URL} target="_blank" rel="noreferrer" className="button ghost">
            View source
          </a>
        </nav>
      </header>

      <main>
        {!result || !parsed || !source ? (
          <section className="hero">
            <h2>Turn a messy CRM export into an import-ready file</h2>
            <p className="lead">
              Drop in a contacts CSV from Dynamics 365, Salesforce, HubSpot or Excel. Names, emails, phones (E.164)
              and countries (ISO codes) are normalised, bad rows are explained, and duplicates are merged. Your file
              never leaves this tab.
            </p>
            <DropZone onLoad={load} />
            <div className="hero-actions">
              <span>No file handy?</span>
              <button type="button" className="button" onClick={() => load(SAMPLE)}>
                Try the sample data
              </button>
            </div>
            <ul className="features">
              <li>
                <strong>Smart header mapping</strong>
                <span>“E-mail”, “emailaddress1” and “Primary Email” all land in one column.</span>
              </li>
              <li>
                <strong>Explains every change</strong>
                <span>Hover a highlighted cell to see the original value and which row it came from.</span>
              </li>
              <li>
                <strong>Transitive dedupe</strong>
                <span>Matches on email, or phone plus surname, and keeps the newest record.</span>
              </li>
            </ul>
          </section>
        ) : (
          <>
            <section className="toolbar" aria-label="Current file">
              <div className="file-chip">
                <span className="file-name">{source.name}</span>
                <button type="button" className="link" onClick={() => setSource(null)}>
                  Use another file
                </button>
              </div>
              <div className="downloads">
                <button type="button" className="button primary" onClick={() => download(`${baseName}_clean.csv`, cleanCsv(result))}>
                  Download clean CSV
                </button>
                <button
                  type="button"
                  className="button"
                  disabled={!result.rejected.length}
                  onClick={() => download(`${baseName}_rejected.csv`, rejectedCsv(result, parsed.headers))}
                >
                  Rejected rows
                </button>
                <button
                  type="button"
                  className="button"
                  onClick={() => download(`${baseName}_report.json`, reportJson(result), 'application/json')}
                >
                  Report
                </button>
              </div>
            </section>

            <StatCards report={result.report} />
            <SettingsPanel options={options} onChange={setOptions} missingFields={parsed.missingFields} />

            <div className="tabs" role="tablist" aria-label="Results">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`tab-${t.id}`}
                  aria-selected={tab === t.id}
                  aria-controls={`panel-${t.id}`}
                  className="tab"
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                  {t.count !== undefined && <span className="count">{t.count}</span>}
                </button>
              ))}
            </div>
            <section className="panel" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
              {tab === 'clean' && <CleanTable result={result} />}
              {tab === 'rejected' && <RejectedList result={result} />}
              {tab === 'duplicates' && <DuplicatesView result={result} />}
              {tab === 'columns' && <ColumnsView headers={parsed.headers} />}
            </section>
          </>
        )}
      </main>

      <footer className="footer">
        Runs entirely client-side. Sample data is synthetic (example.com addresses, 555-01xx numbers). Built with React,
        TypeScript and Vite.
      </footer>
    </div>
  )
}
