# CRM Cleaner (web)

[![CI and deploy](https://github.com/samikshashetty000-max/crm-cleaner-web/actions/workflows/ci.yml/badge.svg)](https://github.com/samikshashetty000-max/crm-cleaner-web/actions/workflows/ci.yml)

**Live app: https://samikshashetty000-max.github.io/crm-cleaner-web/** · [open with sample data](https://samikshashetty000-max.github.io/crm-cleaner-web/?sample)

Clean, validate and dedupe CRM contact CSVs in the browser. Drop in an export from Dynamics 365, Salesforce, HubSpot or Excel and get back an import-ready file, a list of rejected rows with the reason for each, and a JSON report. Everything runs client-side: the file never leaves the tab.

This is the web companion to [crm-data-cleaner](https://github.com/samikshashetty000-max/crm-data-cleaner), a Python CLI for the same job. The cleaning rules are a TypeScript port of that package, and a test checks that both produce identical results on the same sample file.

![Screenshot of the clean contacts view](docs/screenshot.png)

## What it does

- **Maps headers** like `E-mail`, `emailaddress1` or `Primary Email` to one canonical column, and shows the mapping.
- **Normalises fields**: title-cases names (keeping `O'Brien`, `McKay`, `van der`), lower-cases emails and fixes common domain typos (`gmial.com`), converts phones to E.164 using the row's country, and maps country names to ISO codes.
- **Validates rows** (configurable required fields, at least one contact method) and explains every rejection instead of silently dropping data.
- **Merges duplicates** that share an email, or a phone plus surname. Matching is transitive (union-find), the newest record survives and gaps are filled from the others.
- **Explains every change**: cleaned cells are highlighted, and hovering shows the original value or the duplicate row it was filled from.
- **Exports** `clean.csv`, `rejected.csv` and `report.json`, in the same format as the CLI.

## Stack

React 19, TypeScript, Vite, Vitest with Testing Library, oxlint, and PapaParse for RFC 4180 CSV parsing. GitHub Actions runs lint, type check, tests and build on every push and pull request, then publishes the build of `main` to the `gh-pages` branch, which GitHub Pages serves.

```
src/
  lib/normalize.ts   field-level cleaners (port of crm_cleaner.normalize)
  lib/pipeline.ts    header mapping, validation, dedupe and merge with provenance
  lib/csv.ts         parsing and export
  components/        drop zone, stats, settings, tables
```

## Run locally

```bash
npm ci
npm run dev        # http://localhost:5173/crm-cleaner-web/
npm test           # unit + UI tests
npm run build
```

## Data

The sample file is synthetic: `example.com/.org/.net` addresses and reserved 555-01xx / Ofcom drama numbers. No real customer data is used anywhere in this repo.

## License

MIT
