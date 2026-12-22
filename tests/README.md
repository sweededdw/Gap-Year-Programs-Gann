# Tests

Day to day, `node ship.mjs` (see `CLAUDE.md`) runs only the suites a change can affect. GitHub runs all of them on every push, split across six machines (`.github/workflows/test.yml`).

```
node tests/run.mjs admin acct   # just those suites
npm test                        # everything except the live-site check
npm run test:live               # checks the deployed site
VERBOSE=1 npm test              # print every check, not just failures
JOBS=1 npm test                 # one suite at a time (default 3), for a busy Mac
```

Run `npm install` once first (it installs PGlite, an in-memory Postgres for the database tests). Needs Node 22.15+ and Google Chrome (set `CHROME_PATH` if it isn't in the usual place).

- `e2e/*.mjs` drive headless Chrome. Each prints `PASS …` / `FAIL …` lines.
- `db.test.mjs` runs every file in `supabase/migrations/` (twice, to prove they're safe to re-run) in an in-memory Postgres and checks the security rules: who can read and write what, history, conflict detection.
- `api.test.mjs` tests the serverless functions in `api/` with a fake Supabase.
- `mock-supabase.js` stands in for supabase-js in the browser, storing everything in localStorage
  (accounts, tracker rows, the programs/colleges edit tables, history, the error log, `is_admin`).
- `servers.cjs` serves `public/` with the production headers from `vercel.json`.
- The suites name fixed ports (9342 for Chrome, 3124-3127 and 4010 for the servers), but every run swaps in its own free ports (`ports.mjs`), so several runs can go at once.
- The suites have no internet access, except `browse` (real logos and photos), `csp` and `live`, so a slow connection can't fail them.
- Screenshots go to the system temp folder (the path is printed when something fails), or `tests/out/` on GitHub.
- Files named like `photos 2.mjs` or `tour 2.js` are iCloud sync conflict copies, not real files. Delete them (the runner would otherwise run a `… 2.mjs` copy as an extra suite).
