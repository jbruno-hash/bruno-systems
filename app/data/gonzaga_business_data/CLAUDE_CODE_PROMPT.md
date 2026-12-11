# Prompt to give Claude Code

Before you start: your save point is the `before-gonzaga-data` tag. Put the `gonzaga_business_data` folder at `bruno-systems/app/data/gonzaga_business_data/`, open Claude Code from the `bruno-systems` folder, and paste everything below the line.

---

Work on a new git branch called `real-gonzaga-data`, starting from the latest `main`. Don't merge into `main` and don't deploy anything. When I say it's ready, push the branch and open a pull request so the GitHub Actions tests run; I'll merge it myself.

Keep everything that already works: the Supabase sign-in and storage, the AI limits helper, the holidays API route, and the existing tests and GitHub Actions check. Those must still work when you're done. Follow the project's `CLAUDE.md`.

I'm building a class schedule builder app for Gonzaga students. I want to replace the fake business-analytics/finance data with real Gonzaga data for **Spring 2027**: degree requirements for the School of Business only, but real courses and class times for every department. The data is in `app/data/gonzaga_business_data/`. Read `README.md` there first; it explains every file and column.

Before writing code, look through the project and tell me in a few lines how the app currently stores majors, courses and class times, and how you plan to swap in the new data. Then do this:

**1. Load the data**
- Load `programs.csv`, `requirements.csv`, `courses.csv`, `course_equivalents.csv`, `rules.csv`, and `sections_spring2027.csv` into the app's existing data layer. Keep the CSVs as the source of truth. Don't hard-code program, course or section data in components.
- Write a small loader/validation step that fails loudly if a requirement or section references a course code that isn't in `courses.csv`.

**2. Program picker (step one of the app)**
- The student picks a major: Business Administration or Accounting.
- If Business Administration: pick one or more concentrations (`program_type = concentration`). International Business (`second_concentration_only = yes`) can only be added as a second concentration.
- Optional: pick minors. Only show minors whose `available_to` fits a business student (hide "Non-business students only" minors for business majors).
- Show a small "verify with your advisor" badge on any program where `verify_status = VERIFY`.

**3. Required courses view**
- For the chosen programs, build the full requirement list: `BBA_CORE` + the major + each concentration + each minor.
- Group by program, then by `group_label`. Show the rule in plain words ("Take all", "Choose 1 of", "3 credits from").
- Handle each `match_type` as described in the README: COURSE, COURSE_SET, RANGE, UPPER_DIV_SUBJECT, ATTRIBUTE, TEXT.
- The student checks off courses they've already taken. Apply `course_equivalents.csv`, so checking off BMIS 331 satisfies BMIS 301. Legacy courses (`status = legacy`) should still appear in the checklist.
- Mark each group as complete, partly complete, or not started. TEXT groups are shown, not auto-checked.
- Show the rules from `rules.csv` where they apply. Enforce the `check` ones you can: one course can't satisfy two concentrations more than once, and a concentration course can't also count as the Broadening/International/Experiential course.

**4. Schedule builder (Spring 2027)**
- Use `sections_spring2027.csv`. Rows with the same `crn` are one section that meets at more than one time; treat them as one choice whose meetings all have to fit.
- Default to `campus = Main` and `level = undergraduate`. Only show Florence sections if the student turns on a "studying in Florence" option. `courses.csv` has about 3,900 courses and the sections file about 2,300 rows, so load them once and index by course code instead of filtering on every render.
- Let the student add any other course from `courses.csv` to their plan (for example a University Core class or an elective), with a search box by code or title, and schedule it with its real Spring 2027 sections too.
- Only schedule courses the student still needs, whose prerequisites look met (parse codes from `prerequisites`; treat "See Zagweb" as unknown and warn instead of blocking).
- If a needed course has no Spring 2027 section, list it as "Not offered Spring 2027". Don't make up a time.
- Sections with no days/times (online, internship) never conflict.
- Respect the student's time preferences (e.g. no class before 9am, done by 5:30pm) and avoid time conflicts.
- Show the instructor and location. There's no seat or enrollment data on purpose: this is a planning tool, so don't add any "full" or seats logic.
- Keep the sections loader separate so I can drop in a newer sections file with the same columns later and nothing else changes.

**5. Tests**
- Add tests for: a Finance + Business Analytics student (BMIS 301 counted once across both), an MIS + Operations student (OPER 440 shows "Not offered Spring 2027"), an Accounting major, the equivalents mapping, a multi-meeting section, adding a non-business course (e.g. a PHIL or RELI core class) to a plan, and a "no class before 9am" schedule with no conflicts.

Work in small steps and commit to the branch as you go. Run the app and all tests (old and new) before saying you are done, then tell me what you changed and how to run it locally.
