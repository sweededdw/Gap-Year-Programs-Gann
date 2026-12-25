# My Israel Gap Year

Static site, no build step: `public/` is served as is. Vercel deploys `main`. This repo is public.

## Making a change
1. Find the spot with grep (map below). Don't read `data.js`, `app.js` or `styles.css` whole; they are huge.
2. Edit. Keep the change to what was asked.
3. Ship: `node ship.mjs "What changed" <files you edited>`

`ship.mjs` picks the tests the files can affect, runs them, commits only those files, pushes to `main` and waits until the change is live. GitHub then runs every test. So, for an ordinary change:
- Don't run the full suite locally, write new tests, take screenshots, or update docs unless the change needs it.
- Look at the page (`npm run dev`, port 3001) only for layout or visual changes.
- Add or update a test when behavior changes. Use `--full` for logins, saving, privacy rules or anything that touches many pages.
- If ship prints a WARNING about the last full run, tell the user.

Other sessions may be editing this folder. Check `git diff <file>` before shipping: if a file has edits that aren't yours, don't ship it; tell the user.

Database changes are not deployed by a push: `supabase/migrations/*.sql` must be run on Supabase separately.

## Where things are
| To change | Look in |
| --- | --- |
| A program's facts | `public/js/data.js`: grep the program's id. Later blocks override earlier ones, so edit the **last** place that sets the value |
| Daily life, schedules, tracks | `public/js/details.js` (same: last one wins) |
| Hide a program | `offSite` at the end of `data.js` |
| College deferral policies | `public/js/colleges.js` |
| Home, Browse, program page, Compare, Saved, quiz, swipe | `public/js/app.js`: grep `// ----------` for its sections |
| Styles and themes | `public/css/styles.css`: grep `/\* [-=]` for its sections; colors are at the top. Compare's ring of saved programs and its fourth column: `public/css/ring.css` |
| Login page | `public/login.html`, `public/js/auth.js` |
| Community and groups | `public/js/community.js`, `orgs.js` |
| Admin page, quiz designer | `public/js/admin.js`, `quizdesign.js` |
| Contact, help requests, cost, tour, menu | `contact.js`, `help.js`, `cost.js`, `tour.js`, `topbar.js` in `public/js/` |
| Server functions, emails | `api/` |

An admin can also edit program and college facts on the live site at `#/admin`, with no code or deploy.

## Rules
- No emojis on the site.
- Never invent program details. Unknown is `null`, which shows as "Not published".
- Cards show only the essentials; detail goes behind a click.

More: `README.md` (setup), `BACKEND.md` (accounts, security), `tests/README.md`.
