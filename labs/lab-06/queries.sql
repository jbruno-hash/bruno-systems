-- Lab 06 queries for My Schedule. Table and column names match architecture/schema.sql.
-- Run in the Supabase SQL Editor. The editor runs as the database admin, which skips
-- row level security, so results include rows for both seed users (A and B).

-- 1. What is every course in the catalog, newest first?
--    All seed rows were inserted at the same moment, so code is a tie-breaker.
select *
from course
order by created_at desc, code;

-- Result: 7 rows with BFIN 322 showing up twice, once for each user


-- 2. Which sections start at or after 9:00 AM?
select *
from section
where start_time >= '09:00'
order by start_time;

-- Result: 5 rows created, 4 rows for user 1 and 1 row for user 2


-- 3. What is each section's course code and title?
--    A join matches each section to its course through section.course_id = course.id.
select c.code, c.title, s.section_code, s.days, s.start_time, s.end_time
from section s
join course c on c.id = s.course_id
order by c.code, s.section_code;

-- Result: 8 rows created, BFIN 322 showed up 3 times. twice for section 01 and once for section 02


-- 4. How many sections does each course have?
--    A left join keeps courses with no sections, so they show a count of 0.
--    Grouping by c.id keeps each user's copy of a course (e.g. BFIN 322) as its own row.
select c.code, c.title, count(s.id) as section_count
from course c
left join section s on s.course_id = c.id
group by c.id, c.code, c.title
order by c.code;

-- Result: 7 rows created. BFIN 322 showed up twice. one time section_count is 1 and another time section_count is 2


-- 5. Which sections fit no class before 9 and done by 5:30?
--    A section fits if it starts at or after 9:00 AM and ends at or before 5:30 PM.
select c.code, c.title, s.section_code, s.days, s.start_time, s.end_time
from section s
join course c on c.id = s.course_id
where s.start_time >= '09:00'
  and s.end_time   <= '17:30'
order by c.code, s.section_code;

-- Result: 5 rows were created, all unique classes
