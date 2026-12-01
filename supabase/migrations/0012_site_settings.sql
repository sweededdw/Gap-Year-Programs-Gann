-- 0012: site settings admins change on the admin page. The first one is the quiz layout (id 'quiz'), set in
-- the admin page's Quiz tab: which screen each question is on, in what order, which are folded away, which
-- aren't asked, and the wording. Everyone can read it (guests take the quiz too); only admins can change it.
-- Every change is copied to content_history first (the same trigger as programs and colleges), so an older
-- layout can be brought back.
-- Run after 0011 in Supabase → SQL Editor (safe to run again). Until it runs, the site uses its built-in
-- layout, and the designer can still preview drafts and copy them as JSON.

create table if not exists public.site_settings (
  id          text primary key check (char_length(id) <= 60),
  data        jsonb not null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references auth.users (id) on delete set null,
  constraint site_settings_data_size check (pg_column_size(data) < 50000)
);

drop trigger if exists site_settings_touch on public.site_settings;
create trigger site_settings_touch before insert or update or delete on public.site_settings for each row execute function public.content_touch();

alter table public.site_settings enable row level security;
drop policy if exists "Read site settings" on public.site_settings;
drop policy if exists "Admins write site settings" on public.site_settings;
create policy "Read site settings" on public.site_settings for select to anon, authenticated using (true);
create policy "Admins write site settings" on public.site_settings for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

revoke all on public.site_settings from anon, authenticated;
grant select on public.site_settings to anon;
grant select, insert, update, delete on public.site_settings to authenticated;
