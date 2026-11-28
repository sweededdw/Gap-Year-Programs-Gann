# Backend, security, email and data

How accounts, data and email work, and the dashboard settings to check. The site uses its own Supabase project, **Gap Year Finder** (`boeoagusepvnpuhtdagy`). Accounts are separate from ApplicationMaxer.

## What's in place (checked 2026-11-25)
- **Accounts:** Supabase Auth, email and password only (no other providers turned on). Signup requires email confirmation, and the site asks for passwords of at least 8 characters.
- **Data:** one row per student in `public.gap_year_trackers` (`supabase/schema.sql`), protected by row-level security. Logged-out requests to read or write it are refused (checked: both return `42501 permission denied`). Each row is capped at about 500 KB.
- **Saving across devices:** a save only goes through if the account copy hasn't changed since this device last read it. If another device or tab saved first, the student chooses **Load the newer version** or **Keep mine**, so one device can't silently overwrite another.
- **Student controls:** the account menu has **Download my data** (a JSON file), **Delete my saved data** (clears the account copy and this browser's copy) and, once `SUPABASE_SECRET_KEY` is set in Vercel, **Delete my account** (removes the login and everything saved with it, through `api/delete-account.js`).
- **Editing data without code (added 2026-11-25):** admins get **Edit site data** (`#/admin`) in the account menu. Edits go live for everyone on save, every change is kept in history, two editors can't overwrite each other, bad edits are rejected before saving (and skipped if one ever gets into the database). Needs `supabase/migrations/0002_content_admin.sql`. See `supabase/README.md`.
- **Error log:** errors in students' browsers are saved to `client_errors` (5 per visit at most) and shown on the admin page's Errors tab.
- **Bot protection, ready to switch on:** Cloudflare Turnstile on sign-up, log-in, password reset and resend. Off until `TURNSTILE_SITE_KEY` is set in Vercel.
- **Privacy page:** `/privacy`, linked from the login page and the footer.
- **Visit counts:** Vercel Web Analytics script on every page (cookieless). Counts start once Analytics is enabled in Vercel.
- **Tests:** `npm test` runs about 300 browser and API checks; GitHub runs them on every push (`.github/workflows/test.yml`). See `tests/README.md`.
- **Keys:** the browser only ever gets the publishable key from `/api/config`. The secret (service-role) key is never in the repo, the browser or `/api/config`; only `api/delete-account.js` uses it, on the server.
- **Security headers** (`vercel.json`; the local dev server sends the same ones):
  - **Content-Security-Policy:** scripts only from this site, the pinned supabase-js on jsdelivr and Cloudflare Turnstile; data only to `*.supabase.co`; frames only from Turnstile; no inline scripts or event handlers; nobody can frame this site.
  - **Subresource Integrity** on supabase-js: the browser refuses the file if the CDN copy ever changes.
  - **HSTS** with preload (Vercel), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, a `Permissions-Policy` that turns off camera, mic and location, and `Cross-Origin-Opener-Policy`.

## Dashboard settings to check (Supabase → Gap Year Finder project)
1. **Authentication → URL Configuration**
   - Site URL: `https://www.myisraelgapyear.com`
   - Redirect URLs: `https://www.myisraelgapyear.com/login`, `https://israel-gap-year-finder.vercel.app/login` (and `http://localhost:3001/login` for local testing)
2. **Authentication → Emails → SMTP Settings** (Resend, on myisraelgapyear.com; see "Automated emails" below for setting up Resend)
   - Host `smtp.resend.com`, port `465`, username `resend`, password = your Resend API key.
   - Sender email `hello@myisraelgapyear.com`. Sender name: `My Israel Gap Year`.
   - Until Resend is set up, the old Gmail settings keep working (host `smtp.gmail.com`, port `465`, the Gmail address and its App Password), with a limit of about 500 emails a day.
3. **Authentication → Emails → Templates:** paste the four templates from `supabase/email-templates/` (subjects are in that folder's README).
4. **Authentication → Sign In / Providers → Email**
   - Keep **Confirm email** on (it is now).
   - Turn on **Secure email change**.
   - Set **Minimum password length** to 8 to match the site, and require letters and digits.
   - **Leaked password protection** (blocks known breached passwords) needs a paid plan; turn it on if you upgrade.
5. **Authentication → Rate Limits:** keep the email-sending limit modest (Supabase's defaults are fine), so nobody can use the signup form to spam people.
6. **Bot protection:** see step 5 of the checklist below. Turn it on in Supabase only *after* the site key is in Vercel, or log-ins will fail.
7. **Database → Backups:** the free plan has no point-in-time recovery. Students can use **Download my data** in the meantime; a paid plan adds daily backups.

## Your checklist (in order)
1. **Run migration 0002.** SQL editor → paste `supabase/migrations/0002_content_admin.sql` → Run.
2. **Make yourself an admin.** Run the snippet in `supabase/README.md` with your login email, then refresh the site.
3. **Turn on Delete my account.** Supabase → Project Settings → API Keys → Secret keys → create one (name it `vercel-delete-account`) and copy it. Vercel → project → Settings → Environment Variables → add `SUPABASE_SECRET_KEY`, environment **Production**, mark **Sensitive**. Redeploy. Never paste it anywhere else (not in chat, not in code, never with a `NEXT_PUBLIC_` name).
4. **Turn on Analytics.** Vercel → project → Analytics → Enable (free tier is fine).
5. **Turn on bot protection** (before inviting lots of students):
   1. Cloudflare dashboard → Turnstile → Add widget. Hostnames `www.myisraelgapyear.com`, `myisraelgapyear.com` and `israel-gap-year-finder.vercel.app`, mode **Managed**.
   2. Vercel → add `TURNSTILE_SITE_KEY` = the **site key** (Production). Redeploy, open `/login` and check the security box appears.
   3. Only then: Supabase → Authentication → Attack Protection → enable CAPTCHA → Turnstile → paste the **secret key**.
6. **Email from your own domain and automated emails:** see "Automated emails" below.
7. **Optional staging copy:** see `supabase/README.md`.
8. **Privacy page contact:** decide which email students should write to; it gets added to `/privacy`.

## Automated emails (added 2026-11-28)
A daily job (`api/cron/emails.js`, scheduled in `vercel.json` for 13:00 UTC, 8am Eastern in winter) sends through Resend:
- **Deadline reminders**, only to students who turn on **Deadline emails** in the account menu. Covers the programs on their list (application deadlines until they apply, deposit, their interview, decision release while waiting, commit date once accepted) and their colleges' deferral request dates. One email a week ahead (2-7 days left) and one the day before or the day of. Each has an unsubscribe link (`/api/unsubscribe`) and the one-click unsubscribe header that Gmail and Apple Mail show.
- **A welcome email**, once, to each account confirmed in the last 3 days.
- **New Contact-page suggestions**, to every admin's email (or `ADMIN_EMAIL` if there are no admins).

Every email is recorded in `email_log` before it goes out, so nothing is ever sent twice, even if the job runs again. The job reads program dates from `public/js/data.js` plus admin edits, so the reminders match what the site shows.

**To switch it on:**
1. **Run migration 0008.** SQL editor → paste `supabase/migrations/0008_emails.sql` → Run.
2. **Resend:** sign up at resend.com → Domains → Add `myisraelgapyear.com` (region US East). Add the DNS records it shows in Vercel → Domains → myisraelgapyear.com → DNS Records, and wait for "Verified". Then API Keys → create a key with sending access.
3. **Vercel → Settings → Environment Variables** (Production, type Sensitive):
   - `RESEND_API_KEY` = the Resend key. The account-menu switch appears once this is set.
   - `CRON_SECRET` = any long random string (run `openssl rand -hex 24` in Terminal). Vercel sends it to the job so nobody else can trigger it.
   - Optional: `EMAIL_FROM` (default `My Israel Gap Year <hello@myisraelgapyear.com>`), `EMAIL_REPLY_TO` (default `contact@myisraelgapyear.com`), `ADMIN_EMAIL`.
4. Redeploy. Vercel → project → Settings → Cron Jobs lists the job, with a **Run** button for a test.
5. To preview without sending: `curl -H "Authorization: Bearer <CRON_SECRET>" "https://www.myisraelgapyear.com/api/cron/emails?dry=1"` lists who would get what.

**Receiving email at the domain:** Resend only sends. The site lists `contact@myisraelgapyear.com` as its contact address and replies go there, so set up forwarding (for example ImprovMX, free) and add its MX and SPF records in Vercel DNS.
