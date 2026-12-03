-- Fake seed data for My Schedule. Run after schema.sql.
-- Both users must already exist in Supabase Auth (auth.users).
--
-- BEFORE RUNNING: replace PASTE-A-ID and PASTE-B-ID below with the two user ids
-- (Supabase dashboard > Authentication > Users). If you forget, the script stops with
-- "invalid input syntax for type uuid" and nothing is inserted.
--
-- Course titles and section times come from the made-up Spring 2027 sample in specs/v1-spec.md.
-- Seed rows use fixed, readable ids so rows can point at each other:
--   ...-0001-... course   ...-0002-... section   ...-0003-... requirement
--   ...-0004-... plan     ...-0005-... favorite schedule
--   ending 01-09 = user A, ending 11-19 = user B

do $$
declare
  user_a uuid := 'PASTE-A-ID';
  user_b uuid := 'PASTE-B-ID';
begin

  -- Student profiles (one per user, so only 2 rows are possible).
  -- Year values match the app's choices; both users have finished setup.
  insert into student_profile (user_id, year, graduation_term, major, setup_step, setup_done) values
    (user_a, 'Sophomore', 'Spring 2028', 'Business Administration', 5, true),
    (user_b, 'Junior',    'Spring 2028', 'Business Administration', 5, true);

  -- Concentrations and minors
  insert into student_program (user_id, kind, name) values
    (user_a, 'concentration', 'Finance'),
    (user_a, 'concentration', 'Business Analytics'),
    (user_a, 'minor',         'Economics'),
    (user_b, 'concentration', 'Finance'),
    (user_b, 'minor',         'Spanish');

  -- Courses (each user has their own copy of the catalog)
  insert into course (id, user_id, code, title, credits) values
    ('00000000-0000-0000-0001-000000000001', user_a, 'BFIN 322', 'Intermediate Finance', 3),
    ('00000000-0000-0000-0001-000000000002', user_a, 'BFIN 367', 'Financial Reporting and Analysis', 3),
    ('00000000-0000-0000-0001-000000000003', user_a, 'BMIS 301', 'Sys Analysis & Design w/Prog', 3),
    ('00000000-0000-0000-0001-000000000004', user_a, 'BMIS 342', 'Data Analytics for Business', 3),
    ('00000000-0000-0000-0001-000000000005', user_a, 'BFIN 324', 'Financial Modeling', 3),
    ('00000000-0000-0000-0001-000000000011', user_b, 'BFIN 322', 'Intermediate Finance', 3),
    ('00000000-0000-0000-0001-000000000012', user_b, 'ECON 355', 'Regression Analysis', 3);

  -- Sections
  insert into section (id, user_id, course_id, section_code, days, start_time, end_time, data_as_of) values
    ('00000000-0000-0000-0002-000000000001', user_a, '00000000-0000-0000-0001-000000000001', '01', 'MWF', '08:00', '08:50', '2026-11-15'),
    ('00000000-0000-0000-0002-000000000002', user_a, '00000000-0000-0000-0001-000000000001', '02', 'MWF', '10:00', '10:50', '2026-11-15'),
    ('00000000-0000-0000-0002-000000000003', user_a, '00000000-0000-0000-0001-000000000002', '01', 'TR',  '09:25', '10:40', '2026-11-15'),
    ('00000000-0000-0000-0002-000000000004', user_a, '00000000-0000-0000-0001-000000000003', '01', 'MWF', '09:00', '09:50', '2026-11-15'),
    ('00000000-0000-0000-0002-000000000005', user_a, '00000000-0000-0000-0001-000000000004', '01', 'MWF', '12:00', '12:50', '2026-11-15'),
    ('00000000-0000-0000-0002-000000000006', user_a, '00000000-0000-0000-0001-000000000005', '01', 'TR',  '07:30', '08:45', '2026-11-15'),
    ('00000000-0000-0000-0002-000000000011', user_b, '00000000-0000-0000-0001-000000000011', '01', 'MWF', '08:00', '08:50', '2026-11-15'),
    ('00000000-0000-0000-0002-000000000012', user_b, '00000000-0000-0000-0001-000000000012', '02', 'TR',  '10:50', '12:05', '2026-11-15');

  -- Requirements (credits only for chooseOne and category).
  -- key and label match the app's built-in requirement list (app/src/data/program.ts).
  -- The app adds the rest of the program's requirements the first time each user signs in.
  insert into requirement (id, user_id, key, label, group_name, type, credits) values
    ('00000000-0000-0000-0003-000000000001', user_a, 'bfin-322', 'BFIN 322', 'finance', 'course', null),
    ('00000000-0000-0000-0003-000000000002', user_a, 'bmis-301', 'BMIS 301', 'business analytics', 'course', null),
    ('00000000-0000-0000-0003-000000000003', user_a, 'finance-elective', 'Finance elective', 'finance', 'chooseOne', 3),
    ('00000000-0000-0000-0003-000000000004', user_a, 'core-history', 'Core History', 'university core', 'category', 3),
    ('00000000-0000-0000-0003-000000000005', user_a, 'bfin-367', 'BFIN 367', 'finance', 'course', null),
    ('00000000-0000-0000-0003-000000000006', user_a, 'bmis-342', 'BMIS 342', 'business analytics', 'course', null),
    ('00000000-0000-0000-0003-000000000011', user_b, 'bfin-322', 'BFIN 322', 'finance', 'course', null),
    ('00000000-0000-0000-0003-000000000012', user_b, 'core-math', 'Core Math', 'university core', 'category', 3);

  -- Which courses meet which requirements
  insert into requirement_course (user_id, requirement_id, course_id) values
    (user_a, '00000000-0000-0000-0003-000000000001', '00000000-0000-0000-0001-000000000001'),
    (user_a, '00000000-0000-0000-0003-000000000002', '00000000-0000-0000-0001-000000000003'),
    (user_a, '00000000-0000-0000-0003-000000000003', '00000000-0000-0000-0001-000000000005'),
    (user_a, '00000000-0000-0000-0003-000000000005', '00000000-0000-0000-0001-000000000002'),
    (user_a, '00000000-0000-0000-0003-000000000006', '00000000-0000-0000-0001-000000000004'),
    (user_b, '00000000-0000-0000-0003-000000000011', '00000000-0000-0000-0001-000000000011');

  -- Requirements already taken
  insert into taken_requirement (user_id, requirement_id) values
    (user_a, '00000000-0000-0000-0003-000000000004'),
    (user_a, '00000000-0000-0000-0003-000000000006'),
    (user_b, '00000000-0000-0000-0003-000000000012');

  -- Next term plans (one per user, so only 2 rows are possible)
  insert into next_term_plan (id, user_id, term, credit_target) values
    ('00000000-0000-0000-0004-000000000001', user_a, 'Spring 2027', 15),
    ('00000000-0000-0000-0004-000000000011', user_b, 'Spring 2027', 12);

  -- Courses picked for next term (user A: 12 of 15 credits)
  insert into planned_course (user_id, plan_id, course_id) values
    (user_a, '00000000-0000-0000-0004-000000000001', '00000000-0000-0000-0001-000000000001'),
    (user_a, '00000000-0000-0000-0004-000000000001', '00000000-0000-0000-0001-000000000002'),
    (user_a, '00000000-0000-0000-0004-000000000001', '00000000-0000-0000-0001-000000000003'),
    (user_a, '00000000-0000-0000-0004-000000000001', '00000000-0000-0000-0001-000000000005'),
    (user_b, '00000000-0000-0000-0004-000000000011', '00000000-0000-0000-0001-000000000011'),
    (user_b, '00000000-0000-0000-0004-000000000011', '00000000-0000-0000-0001-000000000012');

  -- Time limits: each row is a window to avoid
  insert into time_limit (user_id, kind, days, start_time, end_time, label) values
    (user_a, 'hard', 'MTWRF', '07:00', '09:00', 'No class before 9am'),
    (user_a, 'hard', 'TR',    '12:00', '13:00', 'Work shift'),
    (user_a, 'soft', 'MTWRF', '17:30', '22:00', 'Prefer to finish by 5:30pm'),
    (user_b, 'hard', 'MWF',   '15:00', '18:00', 'Practice'),
    (user_b, 'soft', 'F',     '12:00', '17:00', 'Prefer Friday afternoons free');

  -- Favorite schedules
  insert into favorite_schedule (id, user_id, name, term) values
    ('00000000-0000-0000-0005-000000000001', user_a, 'Early mornings', 'Spring 2027'),
    ('00000000-0000-0000-0005-000000000002', user_a, 'Later Finance start', 'Spring 2027'),
    ('00000000-0000-0000-0005-000000000011', user_b, 'First choice', 'Spring 2027');

  -- Sections in each favorite (the second favorite swaps BFIN 322 to section 02)
  insert into favorite_schedule_section (user_id, favorite_schedule_id, section_id) values
    (user_a, '00000000-0000-0000-0005-000000000001', '00000000-0000-0000-0002-000000000001'),
    (user_a, '00000000-0000-0000-0005-000000000001', '00000000-0000-0000-0002-000000000003'),
    (user_a, '00000000-0000-0000-0005-000000000001', '00000000-0000-0000-0002-000000000004'),
    (user_a, '00000000-0000-0000-0005-000000000001', '00000000-0000-0000-0002-000000000006'),
    (user_a, '00000000-0000-0000-0005-000000000002', '00000000-0000-0000-0002-000000000002'),
    (user_a, '00000000-0000-0000-0005-000000000002', '00000000-0000-0000-0002-000000000003'),
    (user_a, '00000000-0000-0000-0005-000000000002', '00000000-0000-0000-0002-000000000004'),
    (user_a, '00000000-0000-0000-0005-000000000002', '00000000-0000-0000-0002-000000000006'),
    (user_b, '00000000-0000-0000-0005-000000000011', '00000000-0000-0000-0002-000000000011'),
    (user_b, '00000000-0000-0000-0005-000000000011', '00000000-0000-0000-0002-000000000012');

end $$;
