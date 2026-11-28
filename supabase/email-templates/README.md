# Email templates (Supabase Auth)

Paste each file into **Supabase → Authentication → Emails → Templates** for the Gap Year Finder project (`boeoagusepvnpuhtdagy`). Use these subject lines:

| Template in Supabase | File | Subject |
|---|---|---|
| Confirm signup | `confirm-signup.html` | Confirm your email for My Israel Gap Year |
| Reset password | `reset-password.html` | Reset your My Israel Gap Year password |
| Change email address | `change-email.html` | Confirm your new email for My Israel Gap Year |
| Magic link | `magic-link.html` | Your My Israel Gap Year login link |

- `{{ .ConfirmationURL }}` is filled in by Supabase. Keep it exactly as written.
- The logo is a PNG hosted on the site (`/static/logo-email.png`), because Gmail and Outlook don't show SVG images.
- Everything is table-based with inline styles, so it renders in Gmail, Outlook and Apple Mail.
