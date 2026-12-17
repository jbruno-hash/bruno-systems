-- Migration 001: save the student's choices by course code and CRN (real-gonzaga-data branch).
--
-- WHY: the app now reads the real Gonzaga catalog from data/gonzaga_business_data (about 3,900
-- courses and 2,200 sections). The old design copied the whole catalog into each user's own
-- course / section / requirement rows, and those tables can't hold the real data (online sections
-- have no times, some sections meet twice, credits can be 0, and requirement groups are limited
-- to the four fake ones). So the student's checklist, picks and favorites are now saved by
-- course code and CRN instead, in new tables.
--
-- ADDITIVE ONLY: this adds three tables (with RLS, policies and grants) and one column. Nothing that
-- exists today is dropped or renamed (the "drop policy if exists" lines only touch the new tables'
-- own policies, so the file can be re-run). The app
-- still on main keeps working before and after this runs (it never reads the new tables, and the
-- new column has a default).
--
-- WHEN TO RUN: in the Supabase SQL editor, before you sign in to the real-gonzaga-data branch
-- (locally or on a preview) and before you merge it. Running it twice is safe.
-- TO UNDO: run 001_real_gonzaga_data_rollback.sql.

begin;

-- Courses the student has already taken (the checklist), e.g. "BMIS 331".
create table if not exists taken_course (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  course_code text not null,
  created_at  timestamptz not null default now(),
  constraint taken_course_user_code_unique unique (user_id, course_code)
);

-- Courses picked for next term, by course code. Deleting the plan deletes these.
create table if not exists planned_course_code (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  plan_id     uuid not null references next_term_plan (id) on delete cascade,
  course_code text not null,
  created_at  timestamptz not null default now(),
  constraint planned_course_code_unique unique (plan_id, course_code)
);

-- The "studying in Florence" option on the next-term plan.
alter table next_term_plan add column if not exists studying_in_florence boolean not null default false;

-- Sections in each favorited schedule, by CRN (one CRN = one section, even if it meets twice).
create table if not exists favorite_schedule_crn (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references auth.users (id) on delete cascade,
  favorite_schedule_id uuid not null references favorite_schedule (id) on delete cascade,
  crn                  text not null,
  created_at           timestamptz not null default now(),
  constraint favorite_schedule_crn_unique unique (favorite_schedule_id, crn)
);

-- Row level security: the same rule as every other table (see policies.sql).
-- Dropped first so this file can be re-run.
drop policy if exists "taken_course_select_own" on taken_course;
drop policy if exists "taken_course_insert_own" on taken_course;
drop policy if exists "taken_course_update_own" on taken_course;
drop policy if exists "taken_course_delete_own" on taken_course;
drop policy if exists "planned_course_code_select_own" on planned_course_code;
drop policy if exists "planned_course_code_insert_own" on planned_course_code;
drop policy if exists "planned_course_code_update_own" on planned_course_code;
drop policy if exists "planned_course_code_delete_own" on planned_course_code;
drop policy if exists "favorite_schedule_crn_select_own" on favorite_schedule_crn;
drop policy if exists "favorite_schedule_crn_insert_own" on favorite_schedule_crn;
drop policy if exists "favorite_schedule_crn_update_own" on favorite_schedule_crn;
drop policy if exists "favorite_schedule_crn_delete_own" on favorite_schedule_crn;

alter table taken_course enable row level security;

create policy "taken_course_select_own" on taken_course
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "taken_course_insert_own" on taken_course
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "taken_course_update_own" on taken_course
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "taken_course_delete_own" on taken_course
  for delete to authenticated
  using (user_id = (select auth.uid()));

alter table planned_course_code enable row level security;

create policy "planned_course_code_select_own" on planned_course_code
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "planned_course_code_insert_own" on planned_course_code
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "planned_course_code_update_own" on planned_course_code
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "planned_course_code_delete_own" on planned_course_code
  for delete to authenticated
  using (user_id = (select auth.uid()));

alter table favorite_schedule_crn enable row level security;

create policy "favorite_schedule_crn_select_own" on favorite_schedule_crn
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "favorite_schedule_crn_insert_own" on favorite_schedule_crn
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "favorite_schedule_crn_update_own" on favorite_schedule_crn
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "favorite_schedule_crn_delete_own" on favorite_schedule_crn
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- Let signed-in users reach the new tables at all (RLS above then limits them to their own rows).
-- policies.sql grants this for the tables that existed when it ran; new tables need it too, or the
-- app gets "permission denied for table taken_course". Signed-out visitors (anon) still get nothing.
grant select, insert, update, delete on taken_course, planned_course_code, favorite_schedule_crn to authenticated;

commit;
