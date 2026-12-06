// Runs every migration in supabase/migrations against an in-memory Postgres (PGlite) with stand-ins for
// Supabase's auth schema and roles, then checks the row-level security rules, triggers and constraints.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const R = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const db = new PGlite();
const ok = (n, c) => console.log((c ? "PASS " : "FAIL ") + n);
// Supabase stand-ins: roles, auth.users, auth.uid() from a session setting
await db.exec(`
create role anon nologin; create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
grant usage on schema public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
insert into auth.users values ('00000000-0000-0000-0000-00000000000a','admin@x'), ('00000000-0000-0000-0000-00000000000b','student@x');
-- Supabase Storage stand-ins (for 0009 photos): buckets, objects and storage.foldername().
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id), name text, owner uuid, unique (bucket_id, name));
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
alter table storage.objects enable row level security;
grant usage on schema storage to anon, authenticated;
grant select, insert, delete on storage.objects to authenticated;
grant execute on function storage.foldername(text) to authenticated;
`);
// Every migration in order, then all of them again (each must be safe to re-run).
const files = readdirSync(R + "/supabase/migrations").filter((f) => f.endsWith(".sql")).sort();
for (const f of [...files, ...files]) await db.exec(readFileSync(R + "/supabase/migrations/" + f, "utf8"));
ok("migrations run, and run again", true);
await db.exec(`insert into public.admins (user_id) select id from auth.users where email = 'admin@x' on conflict do nothing;`);
await db.exec(`insert into public.admins (user_id) select id from auth.users where email = 'admin@x' on conflict do nothing;`);
ok("admin snippet works twice", (await db.query("select count(*)::int n from admins")).rows[0].n === 1);

const USERS = { c: "00000000-0000-0000-0000-00000000000c", d: "00000000-0000-0000-0000-00000000000d" };
const as = async (who, sql, params) => {
  const uid = who === "admin" ? "00000000-0000-0000-0000-00000000000a" : who === "student" ? "00000000-0000-0000-0000-00000000000b" : USERS[who] || "";
  await db.exec(`set role ${who === "anon" ? "anon" : "authenticated"}; select set_config('request.uid', '${uid}', false);`);
  try { return { rows: (await db.query(sql, params)).rows }; } catch (e) { return { error: e.message }; } finally { await db.exec("reset role;"); }
};
ok("is_admin(): admin true", (await as("admin", "select public.is_admin() v")).rows[0].v === true);
ok("is_admin(): student false", (await as("student", "select public.is_admin() v")).rows[0].v === false);
ok("is_admin(): anon can't call it", !!(await as("anon", "select public.is_admin() v")).error);
let r = await as("student", `insert into programs (id, data) values ('x', '{"id":"x"}') returning id`);
ok("student can't add a program", !!r.error);
r = await as("admin", `insert into programs (id, data, verified_at) values ('aardvark', '{"id":"aardvark","v":1}', '2026-11-25') returning updated_at, updated_by`);
ok("admin can add; updated_by stamped", !r.error && r.rows[0].updated_by === "00000000-0000-0000-0000-00000000000a");
const t1 = r.rows[0].updated_at;
r = await as("student", "select id, data from programs");
ok("student can read programs", r.rows && r.rows.length === 1);
ok("anon can't read programs", !!(await as("anon", "select * from programs")).error);
r = await as("student", `update programs set data = '{"id":"aardvark","hacked":1}' where id = 'aardvark' returning id`);
ok("student update changes nothing", !r.error ? r.rows.length === 0 : true);
await new Promise((res) => setTimeout(res, 5));
r = await as("admin", `update programs set data = '{"id":"aardvark","v":2}' where id = 'aardvark' and updated_at = $1 returning updated_at`, [t1]);
ok("admin update with matching updated_at works", r.rows && r.rows.length === 1);
r = await as("admin", `update programs set data = '{"id":"aardvark","v":3}' where id = 'aardvark' and updated_at = $1 returning updated_at`, [t1]);
ok("stale updated_at matches nothing (conflict detection)", r.rows && r.rows.length === 0);
r = await as("admin", "select table_name, item_id, data from content_history order by id");
ok("history keeps the version before each change", r.rows.length === 1 && r.rows[0].data.v === 1);
ok("student can't read history", (await as("student", "select * from content_history")).rows?.length === 0);
ok("nobody can write history directly", !!(await as("admin", `insert into content_history (table_name, item_id) values ('x','y')`)).error);
r = await as("admin", "delete from programs where id = 'aardvark' returning id");
ok("admin delete works and is kept in history", r.rows.length === 1 && (await as("admin", "select count(*)::int n from content_history")).rows[0].n === 2);
ok("bad college kind refused", !!(await as("admin", `insert into colleges (id, kind, data) values ('X', 'other', '{}')`)).error);
ok("college insert works", !(await as("admin", `insert into colleges (id, kind, data) values ('X', 'not_found', '{"name":"X"}')`)).error);
// error log
r = await as("student", `insert into client_errors (user_id, page, message, user_agent) values ('00000000-0000-0000-0000-00000000000b', '/#/x', 'boom', 'ua')`);
ok("student can log own error", !r.error);
ok("student can't log as someone else", !!(await as("student", `insert into client_errors (user_id, message) values ('00000000-0000-0000-0000-00000000000a', 'fake')`)).error);
ok("student can't read the error log", (await as("student", "select * from client_errors")).rows?.length === 0);
ok("admin reads the error log", (await as("admin", "select * from client_errors")).rows?.length === 1);
ok("huge message refused", !!(await as("student", `insert into client_errors (user_id, message) values ('00000000-0000-0000-0000-00000000000b', repeat('x', 3000))`)).error);
ok("student can't delete errors", (await as("student", "delete from client_errors returning id")).rows?.length === 0 || !!(await as("student", "delete from client_errors")).error);
ok("authenticated can't truncate", !!(await as("admin", "truncate client_errors")).error);
ok("anon can't log errors", !!(await as("anon", `insert into client_errors (message) values ('x')`)).error);
// account deletion cascades
await db.exec(`delete from auth.users where email = 'student@x'`);
ok("deleting a user removes their error rows", (await db.query("select count(*)::int n from client_errors")).rows[0].n === 0);
ok("admins can't add themselves (no insert grant)", !!(await as("student", `insert into admins (user_id) values ('00000000-0000-0000-0000-00000000000a')`)).error);

// ---- 0007 suggestions (Home › Contact)
await db.exec(`insert into auth.users values ('00000000-0000-0000-0000-0000000000e1','sg@x')`);
USERS.sg = '00000000-0000-0000-0000-0000000000e1';
ok("a guest can send a suggestion", !(await as("anon", `insert into suggestions (kind, message) values ('program', 'Add Midreshet X')`)).error);
ok("a student can send one as themselves", !(await as("sg", `insert into suggestions (kind, message, contact) values ('feature', 'A map view', 'a@b.co')`)).error);
ok("can't send as someone else", !!(await as("sg", `insert into suggestions (user_id, message) values ('00000000-0000-0000-0000-00000000000a', 'fake')`)).error);
ok("a guest can't attach a user", !!(await as("anon", `insert into suggestions (user_id, message) values ('00000000-0000-0000-0000-00000000000a', 'fake')`)).error);
ok("unknown kind refused", !!(await as("anon", `insert into suggestions (kind, message) values ('spam', 'hello there')`)).error);
ok("empty or huge message refused", !!(await as("anon", `insert into suggestions (message) values ('  ')`)).error && !!(await as("anon", `insert into suggestions (message) values (repeat('x', 2001))`)).error);
ok("guests can't read suggestions", !!(await as("anon", "select * from suggestions")).error);
ok("students can't read suggestions", (await as("sg", "select * from suggestions")).rows?.length === 0);
ok("admin reads suggestions", (await as("admin", "select * from suggestions")).rows?.length === 2);
ok("students can't delete suggestions", ((await as("sg", "delete from suggestions returning id")).rows?.length ?? 0) === 0);
ok("guests can't change a suggestion", !!(await as("anon", "update suggestions set message = 'changed'")).error);
await db.exec(`delete from auth.users where email = 'sg@x'`);
ok("deleting the account keeps the suggestion without the user", (await db.query("select count(*)::int n from suggestions where user_id is null")).rows[0].n === 2);
ok("admin can delete a suggestion", (await as("admin", "delete from suggestions returning id")).rows?.length === 2);

// ---- 0010 "We want your help!": information for a program or college with missing details
ok("a guest can send missing information for a program", !(await as("anon", `insert into suggestions (kind, message, about_type, about_id, about_name, missing) values ('info', 'Interview is on Zoom', 'program', 'aardvark', 'Aardvark Israel', 'Interview')`)).error);
ok("and for a college", !(await as("anon", `insert into suggestions (kind, message, about_type, about_id, about_name) values ('info', 'Ask by May 1', 'college', 'Tufts University', 'Tufts University')`)).error);
ok("it must be about a program or a college", !!(await as("anon", `insert into suggestions (kind, message, about_type) values ('info', 'hello there', 'school')`)).error);
ok("a huge missing list is refused", !!(await as("anon", `insert into suggestions (kind, message, missing) values ('info', 'hello there', repeat('x', 601))`)).error);
ok("guests still can't read them", !!(await as("anon", "select about_name from suggestions")).error);
ok("admin reads what it's about", (await as("admin", "select about_type, about_id, missing from suggestions where kind = 'info' order by id")).rows?.map((r) => r.about_type + ":" + r.about_id + ":" + (r.missing || "")).join("|") === "program:aardvark:Interview|college:Tufts University:");
ok("admin can delete them", (await as("admin", "delete from suggestions where kind = 'info' returning id")).rows?.length === 2);

// ---- 0003 community: profiles, groups, interests
const C = USERS.c, Dd = USERS.d;
await db.exec(`insert into auth.users values ('${C}','c@x'), ('${Dd}','d@x')`);
ok("anon can't read profiles", !!(await as("anon", "select * from profiles")).error);
r = await as("c", `insert into profiles (user_id, display_name, school, grad_year) values ('${C}', 'Noa L.', 'Gann Academy', 2027) returning visible, share_list`);
ok("list sharing is off by default", r.rows && r.rows[0].share_list === false);
ok("can't add list programs while sharing is off", !!(await as("c", `insert into program_interest (user_id, program_id) values ('${C}', 'kivunim')`)).error);
await as("c", `update profiles set share_list = true where user_id = '${C}'`);
ok("student makes own profile; private by default", !r.error && r.rows[0].visible === false);
ok("owner sees own private profile", (await as("c", "select * from profiles")).rows.length === 1);
ok("others can't see a private profile", (await as("d", "select * from profiles")).rows.length === 0);
ok("can't make a profile for someone else", !!(await as("c", `insert into profiles (user_id, display_name) values ('${Dd}', 'Fake')`)).error);
ok("empty name refused", !!(await as("d", `insert into profiles (user_id, display_name) values ('${Dd}', '   ')`)).error);
ok("link in name refused", !!(await as("d", `insert into profiles (user_id, display_name) values ('${Dd}', 'see https://spam.example')`)).error);
ok("bad grad year refused", !!(await as("d", `insert into profiles (user_id, display_name, grad_year) values ('${Dd}', 'Maya', 1990)`)).error);
await as("c", `insert into org_members (user_id, org_id) values ('${C}', 'bbyo')`);
await as("c", `insert into program_interest (user_id, program_id) values ('${C}', 'aardvark')`);
ok("private student's groups and interests are hidden", (await as("d", "select * from org_members")).rows.length === 0 && (await as("d", "select * from program_interest")).rows.length === 0);
ok("owner sees own groups and interests", (await as("c", "select * from org_members")).rows.length === 1 && (await as("c", "select * from program_interest")).rows.length === 1);
r = await as("c", `update profiles set visible = true where user_id = '${C}' returning updated_at`);
ok("turning the profile on works", r.rows && r.rows.length === 1);
ok("shown profile, groups and interests are visible to other students", (await as("d", "select * from profiles")).rows.length === 1 && (await as("d", "select * from org_members")).rows.length === 1 && (await as("d", "select * from program_interest")).rows.length === 1);
ok("anon still sees nothing", !!(await as("anon", "select * from org_members")).error);
r = await as("d", `update profiles set display_name = 'hacked' where user_id = '${C}' returning user_id`);
ok("can't edit someone else's profile", !r.error ? r.rows.length === 0 : true);
ok("can't move a profile to another account", !!(await as("c", `update profiles set user_id = '${Dd}' where user_id = '${C}'`)).error);
ok("can't join a group as someone else", !!(await as("d", `insert into org_members (user_id, org_id) values ('${C}', 'ncsy')`)).error);
ok("bad group id refused", !!(await as("c", `insert into org_members (user_id, org_id) values ('${C}', 'Bad ID; drop')`)).error);
ok("joining the same group twice refused", !!(await as("c", `insert into org_members (user_id, org_id) values ('${C}', 'bbyo')`)).error);
r = await as("d", `delete from org_members where user_id = '${C}' returning org_id`);
ok("can't remove someone else from a group", !r.error ? r.rows.length === 0 : true);
await as("d", `insert into profiles (user_id, display_name, share_list) values ('${Dd}', 'Dee', true)`);
for (let i = 0; i < 59; i++) await as("d", `insert into program_interest (user_id, program_id) values ('${Dd}', 'p${i}')`);
ok("60th list program allowed", !(await as("d", `insert into program_interest (user_id, program_id) values ('${Dd}', 'p59')`)).error);
ok("61st list program refused", !!(await as("d", `insert into program_interest (user_id, program_id) values ('${Dd}', 'p60')`)).error);
await as("d", `update profiles set share_list = false where user_id = '${Dd}'`);
ok("turning sharing off deletes the shared list at once", (await db.query(`select count(*)::int n from program_interest where user_id = '${Dd}'`)).rows[0].n === 0);
for (let i = 0; i < 31; i++) await as("d", `insert into org_members (user_id, org_id) values ('${Dd}', 'o${i}')`);
ok("groups still capped at 30", (await db.query(`select count(*)::int n from org_members where user_id = '${Dd}'`)).rows[0].n === 30);
await db.exec(`delete from org_members where user_id = '${Dd}'; delete from profiles where user_id = '${Dd}'`);
ok("students can't hide profiles", !!(await as("d", `insert into community_bans (user_id) values ('${C}')`)).error);
ok("students can't see the hidden list", (await as("d", "select * from community_bans")).rows?.length === 0);
r = await as("admin", `insert into community_bans (user_id) values ('${C}') returning banned_by`);
ok("admin can hide a profile", !r.error && r.rows[0].banned_by === "00000000-0000-0000-0000-00000000000a");
ok("hidden profile, groups and interests disappear for students", (await as("d", "select * from profiles")).rows.length === 0 && (await as("d", "select * from org_members")).rows.length === 0);
ok("admin still sees the hidden profile (to unhide it)", (await as("admin", "select * from profiles")).rows.length === 1);
await as("c", `delete from profiles where user_id = '${C}'`);
await as("c", `insert into profiles (user_id, display_name, visible) values ('${C}', 'Back again', true)`);
ok("re-making the profile doesn't undo the hide", (await as("d", "select * from profiles")).rows.length === 0);
r = await as("admin", `delete from community_bans where user_id = '${C}' returning user_id`);
ok("admin can unhide", r.rows && r.rows.length === 1 && (await as("d", "select * from profiles")).rows.length === 1);
await db.exec(`delete from auth.users where id = '${C}'`);
ok("deleting an account deletes its profile, groups and interests", (await db.query(`select (select count(*) from profiles where user_id = '${C}') + (select count(*) from org_members where user_id = '${C}') + (select count(*) from program_interest where user_id = '${C}') as n`)).rows[0].n == 0);

// ---- 0004 student groups: review, word filter, limits, reports
const E = "00000000-0000-0000-0000-00000000000e", F = "00000000-0000-0000-0000-00000000000f", G = "00000000-0000-0000-0000-000000000010", H = "00000000-0000-0000-0000-000000000011";
Object.assign(USERS, { e: E, f: F, g: G, h: H });
await db.exec(`insert into auth.users values ('${E}','e@x'), ('${F}','f@x'), ('${G}','g@x'), ('${H}','h@x')`);
const clean = async (t) => (await db.query("select public.clean_text_ok($1) ok", [t])).rows[0].ok;
ok("word filter: normal names pass", await clean("BBYO Boston chapter") && await clean("Gann seniors heading to Israel") && await clean("Spicy food club") && await clean("Coonamessett") );
ok("word filter: slurs refused", !(await clean("kike club")) && !(await clean("the n1gg@ group")));
ok("word filter: letter swaps and spacing caught", !(await clean("N A Z I")) && !(await clean("k1k3")) && !(await clean("$p1c")));
ok("word filter: hate phrases refused", !(await clean("White Power")) && !(await clean("w h i t e p o w e r")) && !(await clean("Death to Arabs")) && !(await clean("go back to your country")) && !(await clean("14/88")) && !(await clean("H1tler fans")));
ok("word filter: whole words only for short terms", await clean("Pakistan friends") && await clean("Fagin reading group"));
r = await as("e", `insert into student_groups (name, description, kind, parent_org) values ('BBYO Boston chapter', 'Juniors and seniors from Boston', 'chapter', 'bbyo') returning id, status, created_by`);
ok("student creates a group; it starts pending", !r.error && r.rows[0].status === "pending" && r.rows[0].created_by === E);
const gid = r.rows && r.rows[0].id;
ok("pending group is hidden from other students", (await as("f", "select * from student_groups")).rows.length === 0);
ok("creator sees their pending group", (await as("e", "select * from student_groups")).rows.length === 1);
ok("admin sees pending groups", (await as("admin", "select * from student_groups")).rows.length === 1);
ok("hateful group name refused", !!(await as("e", `insert into student_groups (name) values ('Nazi club')`)).error);
ok("hateful description refused", !!(await as("e", `insert into student_groups (name, description) values ('Hiking crew', 'no wetbacks allowed')`)).error);
ok("links refused", !!(await as("e", `insert into student_groups (name, description) values ('Hiking crew', 'join at www.example.com')`)).error);
ok("can't create a group already approved", !!(await as("e", `insert into student_groups (name, status) values ('Sneaky', 'approved')`)).error);
ok("can't create a group for someone else", !!(await as("e", `insert into student_groups (name, created_by) values ('Sneaky', '${F}')`)).error);
ok("creator can't approve their own group", (await as("e", `update student_groups set status = 'approved' where id = '${gid}' returning id`)).rows?.length === 0 || !!(await as("e", `update student_groups set status = 'approved' where id = '${gid}'`)).error);
ok("other students can't join a pending group", !!(await as("f", `insert into org_members (user_id, org_id) values ('${F}', 'g-${gid}')`)).error);
ok("creator can join their pending group", !(await as("e", `insert into org_members (user_id, org_id) values ('${E}', 'g-${gid}')`)).error);
r = await as("admin", `update student_groups set status = 'approved', reviewed_at = now(), reviewed_by = '00000000-0000-0000-0000-00000000000a' where id = '${gid}' returning status`);
ok("admin approves", r.rows && r.rows[0].status === "approved");
ok("approved group is visible and joinable", (await as("f", "select * from student_groups")).rows.length === 1 && !(await as("f", `insert into org_members (user_id, org_id) values ('${F}', 'g-${gid}')`)).error);
await as("e", `insert into student_groups (name) values ('Second group')`); await as("e", `insert into student_groups (name) values ('Third group')`);
ok("4th group refused (limit 3)", !!(await as("e", `insert into student_groups (name) values ('Fourth group')`)).error);
ok("hateful profile name refused", !!(await as("f", `insert into profiles (user_id, display_name) values ('${F}', 'Heil Hitler')`)).error);
ok("normal profile name still works", !(await as("f", `insert into profiles (user_id, display_name, visible) values ('${F}', 'Maya K.', true)`)).error);
ok("student reports a group", !(await as("f", `insert into community_reports (target_type, target_id, reason) values ('group', '${gid}', 'spam')`)).error);
ok("same student can't report twice", !!(await as("f", `insert into community_reports (target_type, target_id) values ('group', '${gid}')`)).error);
ok("can't report as someone else", !!(await as("f", `insert into community_reports (target_type, target_id, reporter) values ('group', '${gid}', '${G}')`)).error);
ok("students can't read reports", (await as("f", "select * from community_reports")).rows?.length === 0);
await as("g", `insert into community_reports (target_type, target_id) values ('group', '${gid}')`);
ok("2 reports: group still shown", (await as("h", `select status from student_groups where id = '${gid}'`)).rows.length === 1);
await as("h", `insert into community_reports (target_type, target_id) values ('group', '${gid}')`);
ok("3 reports: group hidden for review", (await as("h", `select * from student_groups where id = '${gid}'`)).rows.length === 0 && (await as("admin", `select status from student_groups where id = '${gid}'`)).rows[0].status === "review");
ok("admin reads and resolves reports", (await as("admin", "select * from community_reports")).rows.length === 3 && (await as("admin", `update community_reports set resolved = true where target_id = '${gid}' returning id`)).rows.length === 3);
ok("students can't add blocked terms or read them", !!(await as("f", `insert into blocked_terms values ('test', true)`)).error && (await as("f", "select * from blocked_terms")).rows?.length === 0);
ok("admin can add a blocked term", !(await as("admin", `insert into blocked_terms values ('badword', true)`)).error && !(await clean("a badword here")));
ok("other students can't delete someone's group", (await as("f", `delete from student_groups where id = '${gid}' returning id`)).rows?.length === 0);
r = await as("e", `delete from student_groups where id = '${gid}' returning id`);
ok("creator deletes the group; memberships and reports go with it", r.rows.length === 1 && (await db.query(`select count(*)::int n from org_members where org_id = 'g-${gid}'`)).rows[0].n === 0 && (await db.query(`select count(*)::int n from community_reports where target_id = '${gid}'`)).rows[0].n === 0);
r = await as("f", `insert into student_groups (name, description, kind) values ('Camp Ramah Poconos alumni', 'Campers and staff from recent summers', 'camp') returning id, status, kind`);
ok("student creates a camp group; it starts pending", !r.error && r.rows[0].kind === "camp" && r.rows[0].status === "pending");
ok("unknown group type refused", !!(await as("f", `insert into student_groups (name, kind) values ('Mystery crew', 'cult')`)).error);

// ---- 0008: email switch + send log ----
{
  const S = "00000000-0000-0000-0000-0000000000b8", A = "00000000-0000-0000-0000-00000000000a";
  await db.exec(`insert into auth.users values ('${S}', 'mail@x')`);
  USERS.m = S;
  ok("student turns deadline emails on", !(await as("m", `insert into email_prefs (user_id, reminders) values ('${S}', true)`)).error);
  ok("can't turn them on for someone else", !!(await as("m", `insert into email_prefs (user_id, reminders) values ('${A}', true)`)).error);
  let r = await as("m", `insert into email_prefs (user_id, reminders) values ('${S}', false) on conflict (user_id) do update set user_id = excluded.user_id, reminders = excluded.reminders returning reminders`);
  ok("the site's upsert works (turn off again)", !r.error && r.rows[0].reminders === false);
  ok("student can't read the unsubscribe token", !!(await as("m", "select unsub_token from email_prefs")).error);
  ok("student can't set the unsubscribe token", !!(await as("m", `update email_prefs set unsub_token = gen_random_uuid() where user_id = '${S}'`)).error);
  ok("other students can't see the switch", (await as("admin", "select user_id from email_prefs")).rows.length === 0);
  ok("anon can't read it", !!(await as("anon", "select user_id from email_prefs")).error);
  ok("server can find a row by token", (await db.query("select count(*)::int n from email_prefs where unsub_token is not null")).rows[0].n === 1);
  ok("students can't read or write the send log", !!(await as("m", "select * from email_log")).error && !!(await as("m", `insert into email_log (kind, key) values ('welcome', 'x')`)).error);
  await db.query(`insert into email_log (kind, key, user_id) values ('welcome', '${S}', '${S}')`);
  r = await db.query(`insert into email_log (kind, key, user_id) values ('welcome', '${S}', '${S}') on conflict (kind, key) do nothing returning id`);
  ok("same email can't be logged twice", r.rows.length === 0);
}

// ---- 0009: photos (profile photos live at once; group photos wait for an admin; reports, strikes, storage) ----
{
  const P = "00000000-0000-0000-0000-0000000000f1", Q = "00000000-0000-0000-0000-0000000000f2", Rr = "00000000-0000-0000-0000-0000000000f3", A = "00000000-0000-0000-0000-00000000000a";
  Object.assign(USERS, { p: P, q: Q, r: Rr });
  await db.exec(`insert into auth.users values ('${P}', 'p@x'), ('${Q}', 'q@x'), ('${Rr}', 'r@x')`);
  await as("p", `insert into profiles (user_id, display_name, visible) values ('${P}', 'Pia', true)`);
  await as("q", `insert into profiles (user_id, display_name, visible) values ('${Q}', 'Quinn', true)`);
  await as("r", `insert into profiles (user_id, display_name, visible) values ('${Rr}', 'Rafi', true)`);
  const bucket = (await db.query("select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'photos'")).rows[0];
  ok("photos bucket is private, 256 KB, images only", bucket && bucket.public === false && Number(bucket.file_size_limit) === 262144 && bucket.allowed_mime_types.join(",") === "image/webp,image/jpeg,image/png");
  let r = await as("p", `insert into photos (target_type, target_id, path) values ('profile', '${P}', '${P}/me-1.webp') returning status, checked, owner`);
  ok("a profile photo goes live at once, unchecked", !r.error && r.rows[0].status === "live" && r.rows[0].checked === false && r.rows[0].owner === P);
  ok("other students see a live photo of a visible profile", (await as("q", "select * from photos where target_type = 'profile'")).rows.length === 1);
  ok("can't set someone else's photo", !!(await as("q", `insert into photos (target_type, target_id, path) values ('profile', '${P}', '${Q}/me-1.webp')`)).error);
  ok("can't point a photo at someone else's file", !!(await as("q", `insert into photos (target_type, target_id, path) values ('profile', '${Q}', '${P}/me-1.webp')`)).error);
  ok("can't approve your own photo", !!(await as("p", `update photos set checked = true where target_id = '${P}'`)).error);
  r = await as("p", `insert into photos (target_type, target_id, path) values ('profile', '${P}', '${P}/me-2.webp') on conflict (target_type, target_id) do update set target_type = excluded.target_type, target_id = excluded.target_id, path = excluded.path returning path, status`);
  ok("the site's upsert replaces your photo with a new file", !r.error && r.rows[0].path === `${P}/me-2.webp` && r.rows[0].status === "live");
  await as("p", `update profiles set visible = false where user_id = '${P}'`);
  ok("a private profile's photo is hidden from others", (await as("q", "select * from photos where target_type = 'profile'")).rows.length === 0 && (await as("p", "select * from photos")).rows.length === 1);
  await as("p", `update profiles set visible = true where user_id = '${P}'`);
  // Storage: own folder only; view only what you may see.
  ok("upload into your own folder works", !(await as("p", `insert into storage.objects (bucket_id, name, owner) values ('photos', '${P}/me-2.webp', '${P}')`)).error);
  ok("upload into another student's folder is refused", !!(await as("q", `insert into storage.objects (bucket_id, name, owner) values ('photos', '${P}/sneaky.webp', '${Q}')`)).error);
  ok("other students can read the file of a photo they may see", (await as("q", "select name from storage.objects")).rows.length === 1);
  // Reports: 2 different students hide it.
  await as("q", `insert into community_reports (target_type, target_id) values ('photo', 'profile:${P}')`);
  ok("1 photo report: still live", (await db.query(`select status from photos where target_id = '${P}'`)).rows[0].status === "live");
  await as("r", `insert into community_reports (target_type, target_id) values ('photo', 'profile:${P}')`);
  ok("2 photo reports: hidden for review", (await db.query(`select status from photos where target_id = '${P}'`)).rows[0].status === "review");
  ok("a hidden photo and its file are gone for others", (await as("q", "select * from photos where target_type = 'profile'")).rows.length === 0 && (await as("q", "select name from storage.objects")).rows.length === 0);
  // Admin: remove = strike; 2 strikes turn uploads off.
  r = await as("admin", `update photos set status = 'removed', checked = true where target_id = '${P}' returning status, reviewed_by`);
  ok("admin removes it; the review is stamped", !r.error && r.rows[0].status === "removed" && r.rows[0].reviewed_by === A);
  ok("removing counts a strike", (await db.query(`select strikes from photo_strikes where user_id = '${P}'`)).rows[0].strikes === 1);
  ok("students can't read others' strikes or clear their own", (await as("q", "select * from photo_strikes")).rows.length === 0 && (await as("p", `delete from photo_strikes where user_id = '${P}' returning user_id`)).rows.length === 0);
  r = await as("p", `insert into photos (target_type, target_id, path) values ('profile', '${P}', '${P}/me-3.webp') on conflict (target_type, target_id) do update set target_type = excluded.target_type, target_id = excluded.target_id, path = excluded.path returning status`);
  ok("after one strike, a new photo is allowed", !r.error && r.rows[0].status === "live");
  await as("admin", `update photos set status = 'removed' where target_id = '${P}'`);
  ok("after two strikes, the database refuses new photos", !!(await as("p", `insert into photos (target_type, target_id, path) values ('profile', '${P}', '${P}/me-4.webp') on conflict (target_type, target_id) do update set path = excluded.path`)).error);
  ok("and storage refuses the upload", !!(await as("p", `insert into storage.objects (bucket_id, name, owner) values ('photos', '${P}/me-4.webp', '${P}')`)).error);
  // Group photos: only the creator; hidden until approved.
  const g = (await as("q", `insert into student_groups (name, kind) values ('Camp Galil alumni', 'camp') returning id`)).rows[0].id;
  await as("admin", `update student_groups set status = 'approved' where id = '${g}'`);
  ok("only the group's creator can set its photo", !!(await as("r", `insert into photos (target_type, target_id, path) values ('group', '${g}', '${Rr}/g-x.webp')`)).error);
  r = await as("q", `insert into photos (target_type, target_id, path) values ('group', '${g}', '${Q}/g-${g}-1.webp') returning status`);
  ok("a group photo starts pending", !r.error && r.rows[0].status === "pending");
  ok("a pending group photo is hidden from other students", (await as("r", "select * from photos where target_type = 'group'")).rows.length === 0);
  await as("admin", `update photos set status = 'live', checked = true where target_type = 'group'`);
  ok("once an admin approves it, everyone sees it", (await as("r", "select * from photos where target_type = 'group'")).rows.length === 1);
  await as("q", `delete from student_groups where id = '${g}'`);
  ok("deleting the group deletes its photo row", (await db.query(`select count(*)::int n from photos where target_type = 'group'`)).rows[0].n === 0);
  await db.exec(`delete from auth.users where id = '${Q}'`);
  ok("deleting an account deletes its photo rows", (await db.query(`select count(*)::int n from photos where owner = '${Q}'`)).rows[0].n === 0);
}

// ---- 0012 site settings: the quiz layout. Everyone reads it; only admins change it; changes keep history.
{
  let r = await as("anon", "select id from site_settings");
  ok("anon can read site settings (guests take the quiz)", !r.error && r.rows.length === 0);
  r = await as("student", `insert into site_settings (id, data) values ('quiz', '{"steps":[]}') returning id`);
  ok("student can't publish a quiz layout", !!r.error);
  r = await as("anon", `insert into site_settings (id, data) values ('quiz', '{"steps":[]}') returning id`);
  ok("anon can't publish a quiz layout", !!r.error);
  r = await as("admin", `insert into site_settings (id, data) values ('quiz', '{"v":1}') on conflict (id) do update set data = excluded.data returning updated_by`);
  ok("admin can publish (upsert); updated_by stamped", !r.error && r.rows[0].updated_by === "00000000-0000-0000-0000-00000000000a");
  r = await as("admin", `insert into site_settings (id, data) values ('quiz', '{"v":2}') on conflict (id) do update set data = excluded.data returning id`);
  ok("admin can publish again", !r.error);
  r = await as("student", "select data from site_settings where id = 'quiz'");
  ok("students read the latest layout", r.rows && r.rows[0].data.v === 2);
  r = await as("student", `update site_settings set data = '{"v":9}' where id = 'quiz' returning id`);
  ok("student update changes nothing", !r.error ? r.rows.length === 0 : true);
  r = await as("admin", "select data from content_history where table_name = 'site_settings' and item_id = 'quiz' order by id");
  ok("the earlier layout is kept in history", r.rows && r.rows.length === 1 && r.rows[0].data.v === 1);
  r = await as("admin", `insert into site_settings (id, data) values ('big', jsonb_build_object('x', repeat('a', 60000))) returning id`);
  ok("oversized settings are refused", /site_settings_data_size/.test(r.error || ""));
}

// ---- 0013 visits: anyone logs a visit through log_visit(); only admins read the sums through visit_stats().
{
  USERS.v = "00000000-0000-0000-0000-0000000000f7";
  await db.exec(`insert into auth.users values ('${USERS.v}', 'v@x')`);
  const V1 = "11111111-1111-4111-8111-111111111111", V2 = "22222222-2222-4222-8222-222222222222", V3 = "33333333-3333-4333-8333-333333333333";
  let r = await as("anon", "select * from site_visits");
  ok("anon can't read visits", !!r.error);
  r = await as("student", "select * from site_visits");
  ok("students can't read visits", !!r.error);
  r = await as("anon", `insert into site_visits (visitor) values ('${V1}')`);
  ok("nobody writes the visits table directly", !!r.error);
  r = await as("anon", `select public.log_visit('${V1}')`);
  ok("a guest can log a visit", !r.error);
  await as("anon", `select public.log_visit('${V1}')`);
  ok("the same browser counts once per 30 minutes", (await db.query(`select count(*)::int n from site_visits where visitor = '${V1}'`)).rows[0].n === 1);
  await as("v", `select public.log_visit('${V1}')`); // the guest signs up (or logs in) in the same browser
  await as("v", `select public.log_visit('${V1}')`);
  await db.exec(`update site_visits set at = now() - interval '2 days' where visitor = '${V1}'`);
  await as("v", `select public.log_visit('${V1}')`); // comes back two days later
  await as("anon", `select public.log_visit('${V2}')`);   // a guest who never signs up
  await db.exec(`insert into site_visits (at, visitor) values (now() - interval '20 days', '${V3}')`); // an older guest
  r = await as("student", `select public.log_visit(null)`);
  ok("an empty id is ignored", !r.error && (await db.query("select count(*)::int n from site_visits")).rows[0].n === 5);
  r = await as("student", "select public.visit_stats('UTC') s");
  ok("students can't read visit stats", !!r.error);
  r = await as("anon", "select public.visit_stats('UTC') s");
  ok("anon can't read visit stats", !!r.error);
  r = await as("admin", "select public.visit_stats('Not/AZone') s");
  ok("a bad time zone falls back to UTC", !r.error);
  r = await as("admin", "select public.visit_stats('America/New_York') s");
  const s = r.rows && r.rows[0].s;
  ok("stats: 3 visitors, 1 of them with an account, 5 visits", s && s.visitors === 3 && s.withAccount === 1 && s.visits === 5);
  ok("stats: this week 2 visitors, 1 with an account", s && s.visitors7 === 2 && s.withAccount7 === 1);
  ok("stats: 30 days, today last, older guest on its day", s && s.days.length === 30 && s.days.reduce((a, d) => a + d.v, 0) === 4 && s.days.reduce((a, d) => a + d.a, 0) === 2);
  ok("stats: an account's visits (2) and last visit", s && s.users[USERS.v].visits === 2 && !!s.users[USERS.v].last);
  ok("stats: log-ins are null where Supabase's auth log isn't there", s && s.logins === null);
  await db.exec(`create table auth.audit_log_entries (id uuid primary key default gen_random_uuid(), payload json, created_at timestamptz default now());
    insert into auth.audit_log_entries (payload) values ('{"action":"login","actor_id":"${USERS.v}"}'), ('{"action":"login","actor_id":"${USERS.v}"}'), ('{"action":"token_refreshed","actor_id":"${USERS.v}"}');`);
  r = await as("admin", "select public.visit_stats('UTC') s");
  ok("stats: log-ins counted from the auth log (refreshes left out)", r.rows && r.rows[0].s.logins[USERS.v] === 2);
}
