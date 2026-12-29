# FileSure — Company Search

A client-side company discovery application for the FileSure technical assessment. It uses the supplied fictional Indian company dataset (600 records, seven columns). The project is not affiliated with or connected to a live company registry.

## Run in VS Code

Requirements: Node.js 20.19+ or 22 LTS, npm, and internet access for the first dependency installation.

1. Extract the ZIP and open the `filesure-company-search` folder in VS Code.
2. Open the integrated terminal and run:

```sh
npm install
npm run dev
```

3. Open the localhost URL Vite prints (normally http://localhost:5173).

The package versions are pinned in `package.json`. `npm install` creates `package-lock.json`; commit that generated lockfile before submission. No backend, database, API key or environment variables are needed.

## Test and build

```sh
npm test
npm run build
npm run preview
```

Vitest includes the 34 representative acceptance cases (T01–T34) plus exhaustive CIN, current-name and former-name retrieval checks and ranking invariants. The tests specify expected behavior rather than claims of measured performance. Review any test failures before deployment; adjust the Fuse threshold only using representative positive and negative queries. The original CSV is byte-for-byte unchanged.

## Architecture

- React + Vite, plain JavaScript and responsive CSS.
- Papa Parse loads the original CSV bundled with Vite's `?raw` import. Records and indexes are prepared once. No external calls at runtime.
- CIN is the unique identifier. Every record is preserved; companies are never merged by name.
- Names have a full normalized form (legal form retained) and a core form (legal suffix removed only for approximate search).
- Deterministic match tiers: exact registered name, exact former name, normalized registered name, normalized former name, current core/partial, former core/partial, fuzzy. Exact CIN takes its own path before name search.
- Fuse.js searches current and former core names independently, with conservative threshold 0.30 and token coverage checks. Corpus token frequency downweights generic words; fuzzy matching is disabled for short and generic-only queries. A fuzzy score is not a legal identity confidence score.
- Matching results are merged by CIN, retaining the strongest reason plus additional alias reasons. Ties use suffix agreement, match coverage, quality, source, registered name and CIN.
- CIN suggestions support long prefix fragments or single edits (including adjacent transposition); they are never confirmed results. An existing exact CIN is returned as entered even if a typo accidentally identifies a different entity. Filters do not convert an exact match into a suggestion.
- State and status filters are applied after ranking. Empty search with no filters shows a welcome state; empty search with filters browses alphabetically. Results display in batches of 24; CIN suggestions show at most five after filtering.
- Long queries (over 150 characters) are rejected with guidance rather than silently truncated. A single-character query, punctuation-only input and legal-suffix-only input also get guidance.

## Project structure

```
src/
  data/companies.csv         Original dataset
  data/loadCompanies.js     CSV parsing and validation
  search/normalize.js        Normalized names and CINs
  search/searchEngine.js     Deterministic + Fuse matching and ranking
  search/cinSearch.js        Exact CIN and unconfirmed suggestions
  search/filters.js          Order-preserving AND filters
  search/searchEngine.test.js Regression tests
  components/                SearchBar, Filters, CompanyCard,
                             SearchResults, EmptyState
  styles/global.css          Responsive styling
  App.jsx                    Application state and flow
  main.jsx                   React entry point
```

## Deploy to Vercel

Push this folder to a GitHub repository (include the CSV and generated lockfile, exclude `node_modules` and `dist`). In Vercel, import the repository, select the Vite preset, use `npm run build` and output directory `dist`. No environment variables are needed. Verify the deployed URL in a fresh browser and on mobile.

## Demo and submission checklist

- Search `Kaveriya Trading Private Limited`: five exact registered-name records with different CINs, dates and states.
- Try `Kaveriya Tradng`: fuzzy spelling recovery. Select Karnataka + Active and verify the intended CIN `U80190KA2024PTC165760`.
- Search `Lotusfield Healthcare`: current and former name matches, including Tarangini Foods and Udayan Packaging.
- Search `U63241UP2023PTC100000`, then `U63241UP2023PTC100001`: exact lookup versus unconfirmed suggestion.
- Clear the query and select Tamil Nadu: filter-only browse. Use an unrelated query and inspect recovery guidance.
- Run automated tests, production build and deployed smoke tests. Reserve 25 minutes for the demonstration video and 20 minutes for AI chat exports and final submission checks. Verify exact assessment submission instructions separately.

## Verification at packaging time

The original CSV and source files were prepared in a restricted environment where the npm registry could not be resolved. A dependency lockfile could not be generated and the installed-library Vitest suite, Vite build and browser rendering could not be executed there. Run the commands above locally before relying on the application or submitting it.
