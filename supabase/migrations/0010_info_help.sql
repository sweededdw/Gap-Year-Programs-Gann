-- 0010: "We want your help!" Program pages and colleges with missing details ask anyone who knows them to
-- send them in. Those messages are suggestions of a new kind, 'info', saying which program or college they
-- are about and which missing items they fill in. Admins read them on the admin page › Comments › Information.
-- Run after 0007 in Supabase → SQL Editor (safe to run again). Until it runs, the page still sends them as
-- ordinary suggestions (kind 'other', starting "Information for …"), and the admin page lists those too.

alter table public.suggestions drop constraint if exists suggestions_kind_check;
alter table public.suggestions add constraint suggestions_kind_check check (kind in ('program', 'feature', 'fix', 'other', 'info'));

alter table public.suggestions add column if not exists about_type text check (about_type in ('program', 'college'));
alter table public.suggestions add column if not exists about_id   text check (char_length(about_id) <= 160);
alter table public.suggestions add column if not exists about_name text check (char_length(about_name) <= 200);
alter table public.suggestions add column if not exists missing    text check (char_length(missing) <= 600);

-- Same rules as before: anyone can send (guests too, as no one), only admins read and delete.
grant insert (kind, message, contact, page, user_id, about_type, about_id, about_name, missing) on public.suggestions to anon, authenticated;
