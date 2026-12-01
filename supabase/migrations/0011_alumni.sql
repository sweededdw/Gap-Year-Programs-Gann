-- 0011: "Did you do this program?" Alumni offer, from a program page's Student stories, to talk to students
-- who are considering it. Each offer is a suggestion of a new kind, 'alumni', naming the program
-- (about_type 'program', about_id, about_name); the message holds their name, year and what they'd talk
-- about, and `contact` their email. Admins read them on the admin page › Comments › Alumni, check them,
-- and only then add the person to the program page (stories.js). Nothing is shown publicly by itself.
-- Run after 0010 in Supabase → SQL Editor (safe to run again). Until it runs, offers are sent as ordinary
-- suggestions (kind 'other', starting "Alumni contact for …"), and the admin page lists those too.

alter table public.suggestions drop constraint if exists suggestions_kind_check;
alter table public.suggestions add constraint suggestions_kind_check check (kind in ('program', 'feature', 'fix', 'other', 'info', 'alumni'));
