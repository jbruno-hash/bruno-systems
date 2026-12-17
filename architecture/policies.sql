-- Row level security for My Schedule (Supabase Postgres). Run after schema.sql.
-- Every table uses the same rule: a signed-in user can only see and change rows
-- where user_id = auth.uid(). Signed-out visitors (the anon role) get no access.
--   using (...)      = which existing rows the user can select, update, or delete
--   with check (...) = which new or changed rows the user is allowed to save
-- (select auth.uid()) is the same as auth.uid(), but Postgres works it out once per query.

-- 1. student_profile
alter table student_profile enable row level security;

create policy "student_profile_select_own" on student_profile
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "student_profile_insert_own" on student_profile
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "student_profile_update_own" on student_profile
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "student_profile_delete_own" on student_profile
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- 2. student_program
alter table student_program enable row level security;

create policy "student_program_select_own" on student_program
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "student_program_insert_own" on student_program
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "student_program_update_own" on student_program
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "student_program_delete_own" on student_program
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- 3. course
alter table course enable row level security;

create policy "course_select_own" on course
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "course_insert_own" on course
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "course_update_own" on course
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "course_delete_own" on course
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- 4. section
alter table section enable row level security;

create policy "section_select_own" on section
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "section_insert_own" on section
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "section_update_own" on section
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "section_delete_own" on section
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- 5. requirement
alter table requirement enable row level security;

create policy "requirement_select_own" on requirement
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "requirement_insert_own" on requirement
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "requirement_update_own" on requirement
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "requirement_delete_own" on requirement
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- 6. requirement_course
alter table requirement_course enable row level security;

create policy "requirement_course_select_own" on requirement_course
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "requirement_course_insert_own" on requirement_course
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "requirement_course_update_own" on requirement_course
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "requirement_course_delete_own" on requirement_course
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- 7. taken_requirement
alter table taken_requirement enable row level security;

create policy "taken_requirement_select_own" on taken_requirement
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "taken_requirement_insert_own" on taken_requirement
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "taken_requirement_update_own" on taken_requirement
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "taken_requirement_delete_own" on taken_requirement
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- 8. next_term_plan
alter table next_term_plan enable row level security;

create policy "next_term_plan_select_own" on next_term_plan
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "next_term_plan_insert_own" on next_term_plan
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "next_term_plan_update_own" on next_term_plan
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "next_term_plan_delete_own" on next_term_plan
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- 9. planned_course
alter table planned_course enable row level security;

create policy "planned_course_select_own" on planned_course
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "planned_course_insert_own" on planned_course
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "planned_course_update_own" on planned_course
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "planned_course_delete_own" on planned_course
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- 10. time_limit
alter table time_limit enable row level security;

create policy "time_limit_select_own" on time_limit
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "time_limit_insert_own" on time_limit
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "time_limit_update_own" on time_limit
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "time_limit_delete_own" on time_limit
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- 11. favorite_schedule
alter table favorite_schedule enable row level security;

create policy "favorite_schedule_select_own" on favorite_schedule
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "favorite_schedule_insert_own" on favorite_schedule
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "favorite_schedule_update_own" on favorite_schedule
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "favorite_schedule_delete_own" on favorite_schedule
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- 12. favorite_schedule_section
alter table favorite_schedule_section enable row level security;

create policy "favorite_schedule_section_select_own" on favorite_schedule_section
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "favorite_schedule_section_insert_own" on favorite_schedule_section
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "favorite_schedule_section_update_own" on favorite_schedule_section
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "favorite_schedule_section_delete_own" on favorite_schedule_section
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- Table permissions for signed-in users.
-- Row level security only filters which rows a user can reach; Postgres first checks that the
-- role may use the table at all. Without these grants the app got "permission denied for table course".
-- Only the authenticated role is granted access; signed-out visitors (anon) still get nothing.
-- schema.sql drops and recreates the tables, which removes these grants, so always run this file after it.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- 13. taken_course (migration 001)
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

-- 14. planned_course_code (migration 001)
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

-- 15. favorite_schedule_crn (migration 001)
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
