-- 0013: visit counts for the admin page's People tab: how many people open the site, how many of them have an
-- account, and how often each account comes back.
--
-- A "visitor" is one browser: the site keeps a random id in localStorage (gyf:visitor) and sends it once per
-- browser tab session through log_visit(). Signed-in visits also carry the account (auth.uid()), which is how a
-- visitor gets linked to an account. No IP address, no cookies, nothing else about the browser.
-- Nobody reads or writes the table directly: log_visit() adds rows, visit_stats() (admins only) sums them.
--
-- Run after 0012 in Supabase → SQL Editor (safe to run again). Until it runs, the People tab says so and the
-- site works as before (log_visit just fails quietly).

create table if not exists public.site_visits (
  id       bigint generated always as identity primary key,
  at       timestamptz not null default now(),
  visitor  uuid not null,
  user_id  uuid references auth.users (id) on delete set null
);
create index if not exists site_visits_visitor_at on public.site_visits (visitor, at desc);
create index if not exists site_visits_user on public.site_visits (user_id) where user_id is not null;
create index if not exists site_visits_at on public.site_visits (at desc);

alter table public.site_visits enable row level security;
revoke all on public.site_visits from anon, authenticated;

-- Record a visit. The same browser and account count once per 30 minutes (several tabs, quick reloads), and
-- the whole site takes at most 5,000 a hour, so a script sending random ids can't swamp the table.
create or replace function public.log_visit(p_visitor uuid) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare me uuid := auth.uid();
begin
  if p_visitor is null then return; end if;
  if exists (select 1 from public.site_visits where visitor = p_visitor and user_id is not distinct from me
             and at > now() - interval '30 minutes') then return; end if;
  if (select count(*) from public.site_visits where at > now() - interval '1 hour') >= 5000 then return; end if;
  insert into public.site_visits (visitor, user_id) values (p_visitor, me);
end $$;

-- Admins only: totals, visitors per day for the last 30 days (days in the admin's time zone), each account's
-- visits, and each account's log-ins from Supabase's own auth log (null when that log isn't kept).
create or replace function public.visit_stats(tz text default 'UTC') returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  z text := 'UTC';
  out jsonb;
  logins jsonb;
begin
  if not coalesce(public.is_admin(), false) then raise exception 'Admins only' using errcode = '42501'; end if;
  if tz is not null and exists (select 1 from pg_timezone_names where name = tz) then z := tz; end if;

  with linked as (select visitor, bool_or(user_id is not null) acct from public.site_visits group by visitor),
  per_day as (
    select (s.at at time zone z)::date d, count(distinct s.visitor) v, count(distinct s.visitor) filter (where l.acct) a
    from public.site_visits s join linked l using (visitor)
    where s.at > now() - interval '31 days' group by 1),
  week as (select distinct visitor from public.site_visits where at > now() - interval '7 days')
  select jsonb_build_object(
    'since', (select min(at) from public.site_visits),
    'visits', (select count(*) from public.site_visits),
    'visitors', (select count(*) from linked),
    'withAccount', (select count(*) from linked where acct),
    'visitors7', (select count(*) from week),
    'withAccount7', (select count(*) from week w join linked l using (visitor) where l.acct),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('d', to_char(g.d, 'YYYY-MM-DD'), 'v', coalesce(p.v, 0), 'a', coalesce(p.a, 0)) order by g.d), '[]'::jsonb)
             from generate_series(((now() at time zone z)::date - 29)::timestamp, (now() at time zone z)::date::timestamp, interval '1 day') g(d)
             left join per_day p on p.d = g.d::date),
    'users', (select coalesce(jsonb_object_agg(user_id, jsonb_build_object('visits', n, 'last', last)), '{}'::jsonb)
              from (select user_id, count(*) n, max(at) last from public.site_visits where user_id is not null group by user_id) u)
  ) into out;

  -- Log-ins, all time, from Supabase's auth log. Read with dynamic SQL so this works where the log isn't there.
  begin
    execute $q$
      select jsonb_object_agg(uid, n) from (
        select payload->>'actor_id' uid, count(*) n from auth.audit_log_entries
        where payload->>'action' = 'login' and payload->>'actor_id' is not null group by 1) s
    $q$ into logins;
  exception when others then logins := null;
  end;
  return out || jsonb_build_object('logins', logins);
end $$;

revoke all on function public.log_visit(uuid) from public;
revoke all on function public.visit_stats(text) from public;
grant execute on function public.log_visit(uuid) to anon, authenticated;
grant execute on function public.visit_stats(text) to authenticated;
