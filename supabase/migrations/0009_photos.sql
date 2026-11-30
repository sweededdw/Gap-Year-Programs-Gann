-- 0009: profile photos for students, and photos (logos) for student-made groups. Run after 0008 in
-- Supabase → SQL Editor (safe to run again). It creates a private storage bucket named "photos".
--
-- Safety, enforced here and not just in the page:
--   * Photos live in a PRIVATE bucket. Only logged-in students can view one, and only when they could see
--     its owner anyway: a profile photo follows the profile's own visibility (shown, and not hidden by an
--     admin); a group photo shows only once the group AND the photo are approved. Owners and admins always
--     see their own / everything.
--   * Profile photos go live right away, but every new or changed one waits in the admins' "New photos"
--     list (checked = false) until an admin marks it OK or removes it.
--   * Group photos stay private to the group's creator until an admin approves them.
--   * Students can report a photo. Reports from 2 different students hide it at once ("review") until an
--     admin decides.
--   * An admin removing a photo is a strike against its owner. After 2 strikes, that account can't upload
--     photos any more (an admin can clear the strikes in photo_strikes).
--   * Students can only set which photo (the file path in their own folder); the status, the "checked"
--     flag and strikes are set by the database and admins.
--   * Files are at most 256 KB and must be WebP, JPEG or PNG. The page shrinks every photo to a small
--     square and re-encodes it, which also drops hidden details like GPS location.

-- The bucket (private: no public links).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 262144, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- One current photo per profile or group.
create table if not exists public.photos (
  target_type text not null check (target_type in ('profile', 'group')),
  target_id   text not null check (char_length(target_id) <= 60),
  owner       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  path        text not null check (path ~ '^[0-9a-f-]{36}/[a-z0-9-]{1,90}\.(webp|jpg|png)$'),
  status      text not null default 'pending' check (status in ('pending', 'live', 'review', 'removed', 'rejected')),
  checked     boolean not null default false,
  created_at  timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid,
  primary key (target_type, target_id)
);
create index if not exists photos_owner on public.photos (owner);

-- Strikes live apart from the photos, so deleting a photo doesn't wipe them.
create table if not exists public.photo_strikes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  strikes int not null default 0
);

-- Can the viewer see this photo? (Owners and admins: always. Everyone else: only live photos of
-- profiles they can see, or of approved groups.)
create or replace function public.photo_visible(t text, tid text, st text, own uuid) returns boolean
language sql stable security definer set search_path = public
as $$
  select own = auth.uid()
      or public.is_admin()
      or (st = 'live' and (
            (t = 'profile' and tid ~ '^[0-9a-f-]{36}$' and public.profile_shown(tid::uuid))
         or (t = 'group' and exists (select 1 from public.student_groups g where g.id::text = tid and g.status = 'approved'))))
$$;
revoke all on function public.photo_visible(text, text, text, uuid) from public, anon;
grant execute on function public.photo_visible(text, text, text, uuid) to authenticated;

-- Every write goes through here. Students may only point a photo at a new file in their own folder;
-- the database then sets everything else. Admins reviewing (same file) may change status and checked.
create or replace function public.photos_guard() returns trigger
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid(); n int;
begin
  if tg_op = 'UPDATE' and new.path = old.path then
    -- Same file: a review. Only admins, or the database itself when reports hide a photo (that sets
    -- gyf.photo_auto for its own transaction only).
    -- (coalesce: an unset setting is NULL, and "not (false or NULL)" is NULL, which would skip the refusal.)
    if not (public.is_admin() or coalesce(current_setting('gyf.photo_auto', true), '') = 'on') then
      raise exception 'Only an admin can review photos.' using errcode = '42501';
    end if;
    new.owner := old.owner; new.target_type := old.target_type; new.target_id := old.target_id; new.created_at := old.created_at;
    if new.status = 'removed' and old.status <> 'removed' then
      insert into public.photo_strikes (user_id, strikes) values (old.owner, 1)
      on conflict (user_id) do update set strikes = public.photo_strikes.strikes + 1;
    end if;
    new.reviewed_at := now(); new.reviewed_by := case when public.is_admin() then me else null end;
    return new;
  end if;
  -- A new photo (or a new file for an existing one), from its owner.
  select strikes into n from public.photo_strikes where user_id = me;
  if coalesce(n, 0) >= 2 then raise exception 'Photo uploads are turned off for this account.' using errcode = '42501'; end if;
  if split_part(new.path, '/', 1) <> me::text then raise exception 'That file isn''t yours.' using errcode = '42501'; end if;
  if new.target_type = 'profile' and new.target_id <> me::text then raise exception 'You can only set your own photo.' using errcode = '42501'; end if;
  if new.target_type = 'group' and not exists (select 1 from public.student_groups g where g.id::text = new.target_id and g.created_by = me) then
    raise exception 'Only the group''s creator can set its photo.' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' then new.target_type := old.target_type; new.target_id := old.target_id; end if;
  new.owner := me;
  new.status := case when new.target_type = 'profile' then 'live' else 'pending' end;
  new.checked := false;
  new.created_at := now(); new.reviewed_at := null; new.reviewed_by := null;
  return new;
end $$;
drop trigger if exists photos_guard on public.photos;
create trigger photos_guard before insert or update on public.photos for each row execute function public.photos_guard();

-- A deleted group takes its photo row with it (the page deletes the file).
create or replace function public.student_groups_cleanup() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  delete from public.org_members where org_id = 'g-' || old.id::text;
  delete from public.community_reports where target_type = 'group' and target_id = old.id::text;
  delete from public.photos where target_type = 'group' and target_id = old.id::text;
  return old;
end $$;

alter table public.photos enable row level security;
alter table public.photo_strikes enable row level security;
drop policy if exists "See photos you may see" on public.photos;
drop policy if exists "Set own photos" on public.photos;
drop policy if exists "Change own photos or review" on public.photos;
drop policy if exists "Delete own photos or as admin" on public.photos;
create policy "See photos you may see" on public.photos for select to authenticated
  using (public.photo_visible(target_type, target_id, status, owner));
create policy "Set own photos" on public.photos for insert to authenticated with check (owner = (select auth.uid()));
create policy "Change own photos or review" on public.photos for update to authenticated
  using (owner = (select auth.uid()) or (select public.is_admin())) with check (owner = (select auth.uid()) or (select public.is_admin()));
create policy "Delete own photos or as admin" on public.photos for delete to authenticated
  using (owner = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "Own strikes, admins all" on public.photo_strikes;
drop policy if exists "Admins clear strikes" on public.photo_strikes;
create policy "Own strikes, admins all" on public.photo_strikes for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "Admins clear strikes" on public.photo_strikes for delete to authenticated using ((select public.is_admin()));

revoke all on public.photos, public.photo_strikes from anon, authenticated;
grant select, delete on public.photos to authenticated;
grant insert (target_type, target_id, path) on public.photos to authenticated;
-- (Upserting a new file rewrites the key columns too, so they're granted; the guard keeps them unchanged.)
grant update (target_type, target_id, path, status, checked) on public.photos to authenticated;
grant select, delete on public.photo_strikes to authenticated;

-- Reports can name a photo ("profile:<user id>" or "group:<group id>"); 2 reports hide it.
alter table public.community_reports drop constraint if exists community_reports_target_type_check;
alter table public.community_reports add constraint community_reports_target_type_check check (target_type in ('group', 'profile', 'photo'));
create or replace function public.community_reports_act() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.target_type = 'group' and (
    select count(distinct reporter) from public.community_reports
    where target_type = 'group' and target_id = new.target_id and not resolved
  ) >= 3 then
    update public.student_groups set status = 'review' where id::text = new.target_id and status = 'approved';
  elsif new.target_type = 'photo' and (
    select count(distinct reporter) from public.community_reports
    where target_type = 'photo' and target_id = new.target_id and not resolved
  ) >= 2 then
    perform set_config('gyf.photo_auto', 'on', true);
    update public.photos set status = 'review'
      where target_type || ':' || target_id = new.target_id and status = 'live';
    perform set_config('gyf.photo_auto', 'off', true);
  end if;
  return new;
end $$;

-- Storage rules for the bucket: upload only into your own folder (and not once uploads are turned off),
-- view a file only if you may see its photo row, delete your own files (admins: any).
drop policy if exists "photos: upload to own folder" on storage.objects;
drop policy if exists "photos: view if allowed" on storage.objects;
drop policy if exists "photos: delete own or as admin" on storage.objects;
create policy "photos: upload to own folder" on storage.objects for insert to authenticated with check (
  bucket_id = 'photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and coalesce((select strikes from public.photo_strikes where user_id = (select auth.uid())), 0) < 2
);
create policy "photos: view if allowed" on storage.objects for select to authenticated using (
  bucket_id = 'photos' and exists (select 1 from public.photos p where p.path = storage.objects.name)
);
create policy "photos: delete own or as admin" on storage.objects for delete to authenticated using (
  bucket_id = 'photos' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin()))
);
