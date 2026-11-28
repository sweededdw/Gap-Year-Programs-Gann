# My Israel Gap Year

A website for Jewish high school seniors. Create an account, log in, and browse every Israel gap year program: pluralistic programs, Conservative and Reform programs, mechinot, and yeshivot and seminaries. Each program has a page for tracking its application: deadlines, essays, recommendations, documents, aid, visa, college deferral and decision.

**Stack:** static site on **Vercel** · accounts and data in **Supabase** · code on **GitHub**. There are no npm dependencies and no build step.

## How the pieces connect

```
GitHub (push to main) ──► Vercel builds & hosts the site
                              │  /api/config reads the Supabase env vars
                              ▼
Browser ──► Supabase Auth (sign up / log in / reset password)
        └─► Supabase table gap_year_trackers (each user's saved progress, row-level security)
```

## Files

| Path | What it is |
|---|---|
| `public/index.html`, `public/js/app.js` | The finder and program pages (logged-in users only) |
| `public/login.html`, `public/js/auth.js` | Log in, create account, forgot and reset password |
| `public/js/sb.js` | Creates the Supabase client from `/api/config` |
| `public/js/data.js` | All program data. Edit this to update programs. |
| `api/config.js` | Vercel function that gives the browser the **public** Supabase URL and key |
| `supabase/schema.sql` | Creates the progress table and its security rules. Run once. |
| `supabase/migrations/` | Numbered database changes, run in order (see `supabase/README.md`). |
| `public/js/admin.js` | The admin page for editing program and college data (`#/admin`). Loads only for admins. |
| `api/delete-account.js` | Deletes the logged-in student's account. Needs `SUPABASE_SECRET_KEY` in Vercel. |
| `api/cron/emails.js`, `api/_emails.js`, `api/unsubscribe.js`, `public/js/emails.js` | Daily deadline reminders, welcome email and suggestion alerts through Resend, the unsubscribe page, and the account-menu switch. Setup in `BACKEND.md` → Automated emails. |
| `public/privacy.html` | The privacy page. |
| `public/js/community.js`, `public/js/orgs.js` | The Community page (`#/community`): opt-in profiles, organizations (BBYO, NCSY, ...) and who's interested in each program. The organization list, with sources, is in `orgs.js`. Students can also create their own groups (admin review first, hateful wording refused, reports). |
| `tests/` | Browser and API tests (`npm test`); GitHub runs them on every push. |
| `vercel.json` | Serves `public/`, gives clean URLs (`/login`), sets security headers |
| `dev-server.js` | Local preview (`npm run dev`) |
| `research/` | Research notes and sources |

## One-time setup checklist

This site has **its own Supabase project, "Gap Year Finder"** (project ID `boeoagusepvnpuhtdagy`). Accounts are separate from ApplicationMaxer, so students create a login here. Everything below happens in that project.

### Vercel environment variables (already set)
1. `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set for Production, Preview and Development. They point at the Gap Year Finder project. `api/config.js` reads them (or `SUPABASE_URL` and the anon key) and never reads the service-role key.
2. After changing them, **redeploy** (Deployments → ⋯ → Redeploy). Env changes only apply to new deployments.

### Supabase (https://supabase.com/dashboard/project/boeoagusepvnpuhtdagy)
3. **Run the schema:** SQL Editor → New query → paste `supabase/schema.sql` → Run. Choose "Run query" if it warns about destructive operations; it only touches this site's table. It's safe to run again. (Done on 2026-11-24.)
4. **URLs:** Authentication → URL Configuration.
   - **Site URL:** `https://www.myisraelgapyear.com`
   - **Redirect URLs:** add `https://www.myisraelgapyear.com/login` and keep `https://israel-gap-year-finder.vercel.app/login`. Also add `https://*-sweededdws-projects.vercel.app/login` if you want preview deployments to work.
5. **Email confirmation:** Authentication → Sign In / Providers → Email.
   - **Confirm email ON** (recommended): new users must click a link before logging in. The site handles this ("check your email", "resend").
   - **OFF:** users get in immediately after signing up.
6. **Emails that actually arrive:** Supabase's built-in email is rate-limited and meant for testing. For real users, add SMTP (for example Resend, Postmark or SendGrid) under Authentication → Emails → SMTP Settings, and customize the Confirm signup and Reset password templates.

### Vercel
7. **Deployment Protection:** Settings → Deployment Protection. Make sure the production domain is public, or visitors will hit a Vercel login wall. `www.myisraelgapyear.com` (bought through Vercel; `myisraelgapyear.com` redirects to it) and `israel-gap-year-finder.vercel.app` are public today.

### GitHub
8. The Vercel project is linked to `sweededdw/Gap-Year-Programs-Gann`. Every push to `main` deploys to production, and every other branch or PR gets a preview URL.

## Check that it works
1. Open the production URL in a private window. You should land on `/login`.
2. Create an account. You should either be logged in right away or told to check your email (depending on step 3).
3. Star a program, log out, log back in on another browser. The star should still be there.
4. Try **Forgot password?**. The email link should open a "Choose a new password" form.

## Local preview

```bash
cd "/Users/adamfarb/Desktop/Gap Year Programs Gann/Gap Year Programs Gann"
npm start        # starts the site on http://localhost:3001 and opens your browser
```

- If it's already running, `npm start` just opens it. Press **Ctrl+C** in that Terminal to stop it.
- It uses port **3001**, so it doesn't clash with other apps on 3000.
- Supabase settings come from `.env.local` (git-ignored):
  `NEXT_PUBLIC_SUPABASE_URL=…` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=…`
- **Optional one-word shortcut:** paste this once into Terminal, then open a new Terminal window. After that, typing `gapyear` from anywhere starts and opens the site.
  ```bash
  echo 'alias gapyear="cd \"/Users/adamfarb/Desktop/Gap Year Programs Gann/Gap Year Programs Gann\" && npm start"' >> ~/.zshrc
  ```
- Opening `public/index.html` directly also works, but without accounts. Progress is then saved in that browser only.

## How matching works

The quiz has two short screens.

1. **The basics** are dealbreakers that remove programs before any scoring: community, tuition budget, setting, your current Hebrew level, and must-haves (semester option, college credit). Each group defaults to "Any" (Hebrew defaults to "Skip"). Hebrew level is scored rather than a hard filter: programs well above your level rank lower, and someone with no Hebrew skips programs that switch fully to Hebrew (rating 5).
2. **What matters to you** has seven rows: academics, social scene, internships, service, independence, peer mix and adventure. Each row is a 1–5 scale with short labels at each end, or "Don't care". An optional section adds field and city.

Every program has a **1–5 rating in 12 categories** (`PROFILES` in `public/js/data.js`). `e` ratings are estimates from the program type and show as ≈; `p` ratings come from what the program publishes; `-` means unknown. Fit per answered row = 1 − |want − rating| / 4. The match % is the average fit, plus field and city picks. The **Top 3** page explains each match ("Matched on …", weaker spots, a per-category bar), and program pages show all 12 ratings under "How it rates".

## Notes
- Program data (`public/js/data.js`) is public research, so it isn't secret. The login controls who uses the tracker, not who can technically download the list.
- Each program in `data.js` has an `app` block (`deadlines`, `portal`, `essays`, `interview`, `recs`, `fees`, `aid`, `visa`, `decision`). Leave a value `null` when the program doesn't publish it, and the page will show "Not published". Data was researched on 2026-11-24 for the 2027–28 cycle.

## Backend, security and email
See [BACKEND.md](BACKEND.md) for how accounts and data are protected, and the Supabase dashboard settings to check (URLs, Gmail SMTP, email templates, password rules).

## Product questions
See [PRODUCT-QUESTIONS.md](PRODUCT-QUESTIONS.md): market size, what program data to show, how students decide, data sourcing, and why use this over Masa's search.

## Ideas for later
- **Social layer** (inspired by Facebook's Wall, Friends, News Feed and People You May Know):
  - **See who else is interested.** Built (Community page, 2026-11-26): opt-in profiles, 19 organizations to join, "I'm interested" on each program, and who from your groups is looking at what. The profiles table and privacy rules are in `supabase/migrations/0003_community.sql`; Friends, Wall and Feed can build on them.
  - **Friends.** Connect with other students. In graph terms, each student is a node and each friendship an edge.
  - **Wall.** A profile page showing the programs you're interested in or applying to, where friends can leave posts.
  - **Feed.** Friends' activity, newest first: saved a program, applied, got in, committed.
  - **People You May Know.** Suggest students based on mutual friends (weighing how many, how recent and how close), the same school or grad year, and the same programs saved.
  - **Privacy from day one.** When Facebook launched News Feed in 2006 without privacy controls, users protested and the controls were added a few days later. So everything here should be opt-in, with per-item visibility (only me / friends / my school) and an easy way to hide activity or remove yourself. This needs Supabase tables (profiles, friendships, interests, posts) with row-level security.
- **Recent Gann students per program.** The count would come from the school, since it isn't public.
- **What each program looks for.** Admissions criteria for each program.
- **Student stories.** Fill `public/js/stories.js` with real testimonials and alumni contacts, with their permission. The program pages already have a spot for them.
