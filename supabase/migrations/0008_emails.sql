-- 0008: automated emails (deadline reminders, welcome email, new-suggestion alerts).
-- The daily job in api/cron/emails.js does the sending with the secret key; students only
-- turn reminders on or off for themselves. Safe to run more than once.

-- One row per student who has made a choice. No row = reminders off.
create table if not exists public.email_prefs (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  reminders   boolean not null default false,
  unsub_token uuid not null default gen_random_uuid() unique,
  updated_at  timestamptz not null default now()
);

alter table public.email_prefs enable row level security;
drop policy if exists "Read own email prefs"   on public.email_prefs;
drop policy if exists "Insert own email prefs" on public.email_prefs;
drop policy if exists "Update own email prefs" on public.email_prefs;
create policy "Read own email prefs" on public.email_prefs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Insert own email prefs" on public.email_prefs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own email prefs" on public.email_prefs
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Students can only set the on/off switch; the unsubscribe token is never theirs to see or change.
-- (user_id is updatable only so the site's upsert works; the policies above pin it to their own id.)
revoke all on public.email_prefs from anon, authenticated;
grant select (user_id, reminders, updated_at) on public.email_prefs to authenticated;
grant insert (user_id, reminders) on public.email_prefs to authenticated;
grant update (user_id, reminders) on public.email_prefs to authenticated;

create or replace function public.email_prefs_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists email_prefs_touch on public.email_prefs;
create trigger email_prefs_touch before update on public.email_prefs for each row execute function public.email_prefs_touch();

-- Every email the job has sent, so nothing goes out twice. Only the server reads or writes it.
create table if not exists public.email_log (
  id      bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete cascade,
  kind    text not null check (kind in ('welcome', 'reminder', 'suggestion')),
  key     text not null check (char_length(key) <= 300),
  sent_at timestamptz not null default now(),
  unique (kind, key)
);
create index if not exists email_log_sent_at on public.email_log (sent_at desc);
alter table public.email_log enable row level security;
revoke all on public.email_log from anon, authenticated;
