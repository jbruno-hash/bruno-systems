-- Schema for My Schedule (Supabase Postgres). Matches architecture/erd.md.
-- Every table has user_id -> auth.users(id), so every table can use the same
-- row level security rule: user_id = auth.uid(). Policies go in policies.sql.
-- Tables are created in dependency order: a table is created before any table that points to it.
-- Every check constraint has its own name, so Postgres never picks a name that could clash.
--
-- Since migration 001 (migrations/001_real_gonzaga_data.sql) the app reads the course catalog from
-- the CSV files in app/data/gonzaga_business_data and saves the student's choices by course code
-- and CRN (tables 13-15 and next_term_plan.studying_in_florence). Tables 3-7, 9 and 12 (the per-user
-- catalog copy) are still here but no longer used by the app.

-- Drop existing tables so this file can be re-run. WARNING: this deletes all data in these
-- tables and their row level security policies. After re-running, run policies.sql and seed.sql again.
-- Dropped in reverse dependency order: a table is dropped before any table it points to.
drop table if exists favorite_schedule_crn cascade;
drop table if exists planned_course_code cascade;
drop table if exists taken_course cascade;
drop table if exists favorite_schedule_section cascade;
drop table if exists favorite_schedule cascade;
drop table if exists time_limit cascade;
drop table if exists planned_course cascade;
drop table if exists next_term_plan cascade;
drop table if exists taken_requirement cascade;
drop table if exists requirement_course cascade;
drop table if exists requirement cascade;
drop table if exists section cascade;
drop table if exists course cascade;
drop table if exists student_program cascade;
drop table if exists student_profile cascade;

-- 1. Student profile: one per user
create table student_profile (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  year            text not null,                 -- e.g. second-year
  graduation_term text not null,                 -- e.g. Spring 2028
  major           text not null,
  setup_step      int  not null default 1        -- which setup wizard step the student is on
                    constraint student_profile_setup_step_check check (setup_step between 1 and 5),
  setup_done      boolean not null default false, -- true once the student finishes step 5
  created_at      timestamptz not null default now(),
  constraint student_profile_user_unique unique (user_id)
);

-- 2. Concentrations and minors
create table student_program (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       text not null
               constraint student_program_kind_check check (kind in ('concentration', 'minor')),
  name       text not null,
  created_at timestamptz not null default now()
);

-- 3. Course catalog (each user has their own copy)
create table course (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  code       text not null,                      -- e.g. BFIN 322
  title      text not null,
  credits    int  not null
               constraint course_credits_positive_check check (credits > 0),
  created_at timestamptz not null default now(),
  constraint course_user_code_unique unique (user_id, code)
);

-- 4. Sections offered for a course
create table section (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  course_id    uuid not null references course (id) on delete cascade,
  section_code text not null,                    -- e.g. 01
  days         text not null,                    -- e.g. MWF, TR
  start_time   time not null,
  end_time     time not null,
  data_as_of   date not null,                    -- date the section data was current (NFR-3)
  created_at   timestamptz not null default now(),
  constraint section_course_code_unique unique (course_id, section_code),
  constraint section_times_check check (end_time > start_time)
);

-- 5. Program requirements
create table requirement (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  key        text not null,                      -- matches the app's requirement id, e.g. bfin-322
  label      text not null,
  group_name text not null
               constraint requirement_group_name_check check (group_name in
                 ('university core', 'business core', 'finance', 'business analytics')),
  type       text not null
               constraint requirement_type_check check (type in ('course', 'chooseOne', 'category')),
  credits    int                                 -- null for course type; credits come from the course
               constraint requirement_credits_positive_check check (credits > 0),
  created_at timestamptz not null default now(),
  constraint requirement_course_type_no_credits_check check (type <> 'course' or credits is null),
  constraint requirement_user_key_unique unique (user_id, key)
);

-- 6. Which courses can meet which requirements (many-to-many)
create table requirement_course (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  requirement_id uuid not null references requirement (id) on delete cascade,
  course_id      uuid not null references course (id) on delete cascade,
  created_at     timestamptz not null default now(),
  constraint requirement_course_unique unique (requirement_id, course_id)
);

-- 7. Requirements the student has checked off as taken
create table taken_requirement (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  requirement_id uuid not null references requirement (id) on delete cascade,
  course_id      uuid references course (id) on delete cascade, -- only for choose-one: which course was taken
  created_at     timestamptz not null default now(),
  -- nulls not distinct: a requirement with no course_id still can't be checked off twice
  constraint taken_requirement_unique unique nulls not distinct (user_id, requirement_id, course_id)
);

-- 8. Next term plan: one per user
create table next_term_plan (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  term          text not null,                   -- e.g. Spring 2027
  credit_target int  not null
                  constraint next_term_plan_credit_target_positive_check check (credit_target > 0),
  studying_in_florence boolean not null default false, -- migration 001: show Florence sections
  created_at    timestamptz not null default now(),
  constraint next_term_plan_user_unique unique (user_id)
);

-- 9. Courses picked for next term
create table planned_course (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  plan_id    uuid not null references next_term_plan (id) on delete cascade,
  course_id  uuid not null references course (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint planned_course_unique unique (plan_id, course_id)
);

-- 10. Hard limits and soft preferences (a time window to avoid)
create table time_limit (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       text not null
               constraint time_limit_kind_check check (kind in ('hard', 'soft')),
  days       text not null,                      -- e.g. MTWRF
  start_time time not null,
  end_time   time not null,
  label      text,                               -- optional, e.g. No class before 9am
  created_at timestamptz not null default now(),
  constraint time_limit_times_check check (end_time > start_time)
);

-- 11. Favorited schedules
create table favorite_schedule (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  name       text not null,
  term       text not null,                      -- e.g. Spring 2027
  created_at timestamptz not null default now()
);

-- 12. Sections in each favorited schedule (includes any swaps)
create table favorite_schedule_section (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references auth.users (id) on delete cascade,
  favorite_schedule_id uuid not null references favorite_schedule (id) on delete cascade,
  section_id           uuid not null references section (id) on delete cascade,
  created_at           timestamptz not null default now(),
  constraint favorite_schedule_section_unique unique (favorite_schedule_id, section_id)
);

-- 13. Courses the student has already taken, by course code (migration 001)
create table taken_course (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  course_code text not null,                     -- e.g. BMIS 331
  created_at  timestamptz not null default now(),
  constraint taken_course_user_code_unique unique (user_id, course_code)
);

-- 14. Courses picked for next term, by course code (migration 001)
create table planned_course_code (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  plan_id     uuid not null references next_term_plan (id) on delete cascade,
  course_code text not null,
  created_at  timestamptz not null default now(),
  constraint planned_course_code_unique unique (plan_id, course_code)
);

-- 15. Sections in each favorited schedule, by CRN (migration 001)
create table favorite_schedule_crn (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references auth.users (id) on delete cascade,
  favorite_schedule_id uuid not null references favorite_schedule (id) on delete cascade,
  crn                  text not null,            -- one CRN = one section, even if it meets twice
  created_at           timestamptz not null default now(),
  constraint favorite_schedule_crn_unique unique (favorite_schedule_id, crn)
);
