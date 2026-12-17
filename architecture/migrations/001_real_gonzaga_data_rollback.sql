-- Rollback for migration 001 (001_real_gonzaga_data.sql): removes exactly what it added.
-- WARNING: deletes every saved checklist, next-term pick and favorite made with the
-- real-gonzaga-data version of the app. The old tables, and the app on main, are not touched.
-- Run it in the Supabase SQL editor only if you want to undo the migration (e.g. you decide not
-- to merge the branch). Running it twice is safe.

begin;

drop table if exists favorite_schedule_crn;
drop table if exists planned_course_code;
drop table if exists taken_course;
alter table next_term_plan drop column if exists studying_in_florence;

commit;
