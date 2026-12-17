# Real Gonzaga data, spec

## Intent
For Gonzaga School of Business students planning Spring 2027. v1 ran on a made-up sample program and made-up sections, so its checklist and schedules couldn't be trusted for a real plan (I2, I3). This feature replaces them with Gonzaga's real data:

- the 2026–27 course catalog (all 3,891 courses);
- every Spring 2027 section (2,206, with real days, times, rooms and instructors);
- the School of Business's majors, concentrations, minors and their requirements.

The student picks their real program, checks off what they've taken, and gets schedules built from classes that are actually offered. Prerequisites are checked, and courses with no Spring 2027 section are labeled "Not offered Spring 2027". See [requirements](../discovery/requirements.md) (FR-2, FR-8, FR-13, NFR-3).

Built on branch `real-gonzaga-data`, merged in PR #15 (2026-12-17). Changes to the v1 behavior are noted in [v1-spec.md](v1-spec.md) and [user-stories.md](user-stories.md).

## Stories and acceptance criteria
See [specs/user-stories.md](user-stories.md):
- S1 (FR-8): Set up my program and mark what I've taken (updated for the real programs)
- S3 (FR-1, FR-2, FR-4, FR-5, FR-11, FR-12): Get my best schedules (updated for real sections)
- S4 (FR-2, FR-8, FR-13, NFR-3): Plan with Gonzaga's real courses and sections (new)

## Screens and flow
No new screens. The setup wizard keeps its five steps, in the same order (year first). What changes on each:

1. **Year and graduation term:** unchanged.
2. **Program:** majors, concentrations and minors come from `programs.csv`.
   - **Major:** Business Administration or Accounting.
   - **Concentrations:** Business Administration needs one or more. International Business can only be a *second* concentration (rule R8). An Accounting major may add International Business only.
   - **Minors:** optional. Minors for non-business students are hidden.
   - **Note:** one small gray line under the choices: "Requirements are from Gonzaga's 2026–27 catalog. Confirm your plan with your advisor."
3. **Checklist:** the BBA business core, then the major, each concentration and each minor.
   - Inside each program, courses are grouped by requirement group. Each group shows its rule in plain words ("Take all", "Choose 1 of", "3 credits from") and a status: Complete, Partly complete, Not started, Check with your advisor, or Not needed.
   - Each program lists its rules from `rules.csv`.
   - A box at the bottom ("Other courses you've taken") uses the course search to add a course taken under another number.
4. **Next term:**
   - The "Still needed" list is grouped by program and group, and each course is shown once even when it counts for two groups.
   - Each course row may show "Not offered Spring 2027", "Needs <course>" (can't be picked yet) or "Check prerequisites in Zagweb" (a warning only).
   - A checkbox reads "I'm studying in Florence in Spring 2027".
   - "Add another course" searches the whole catalog, for example to add PHIL 201.
5. **Limits:** unchanged.

**Results:**
- **Calendar boxes:** course code, section and time only. The room and instructor are in the hover popup and the Sections panel.
- **Untimed sections:** sections with no set time (online, internships) are listed under the calendar instead of on it.
- **Weekends:** Saturday and Sunday columns appear only when a picked section meets on those days.

## Data

### Course data (read-only, from CSV files)
The files in `app/data/gonzaga_business_data/` are the source of truth; nothing about programs, courses or class times is written into the code. They were pulled on 2026-12-10 from:
- the Gonzaga 2026–27 Academic Catalog (courses, and the School of Business requirements);
- Gonzaga's public class search (Spring 2027 sections).

Their `README.md` explains every column.

| File | One row per | Used for |
|---|---|---|
| `programs.csv` | program | The Program step |
| `requirements.csv` | course option in a requirement group | The checklist and "Still needed" |
| `courses.csv` | course | Titles, credits, prerequisites, attributes, course search |
| `course_equivalents.csv` | old or alternate course code | Legacy, honors and cross-listed courses that count as another course |
| `rules.csv` | rule | Rules shown on the checklist; R5–R12 are also enforced |
| `sections_spring2027.csv` | class meeting | Sections; rows with the same CRN are one section that meets at several times |

How they're loaded:
- **Server:** reads and checks all six files once (`src/data/loadFromDisk.ts`) and serves them at `GET /api/catalog`. That's about 2 MB, or 156 KB compressed.
- **Browser:** downloads them once per visit and indexes them by course code and CRN (`src/data/catalog.ts`).
- **Checks:** if a requirement or section names a course code that isn't in `courses.csv`, loading stops and lists every problem instead of showing half-right data. `npm run check-data` runs the same checks from the command line.
- **Sections loader:** separate from the others (`src/data/sectionsLoader.ts`), so a newer sections file with the same columns can be dropped in.

Data types (`src/lib/types.ts`):
- **Program:** id (e.g. `CON_FINC`), name, type (degree_core | major | concentration | minor), parent, secondConcentrationOnly, verify (loaded, not shown), notes
- **RequirementGroup:** programId, groupId, label, rule (ALL | CHOOSE_N | CHOOSE_CREDITS | TEXT), chooseCount, credits, options[]
- **RequirementOption:** text, matchType (COURSE | COURSE_SET | RANGE | UPPER_DIV_SUBJECT | ATTRIBUTE | TEXT), codes[]
- **Course:** code, title, credits (min–max), level, status (active | legacy), prerequisites, attributes[]
- **Section:** courseCode, sectionId, crn, title, credits, campus, level, scheduleType, instructor, meetings[]
- **Meeting:** days (M T W R F S U), startTime, endTime, location. A section with no set time has no meetings.

### Student data (Supabase, saved by course code and CRN)
The student's choices are saved by course code and CRN, not as copies of catalog rows. The catalog can then be replaced without touching anyone's saved data.

Migration 001 (`architecture/migrations/001_real_gonzaga_data.sql`, run 2026-12-16) added:

| Table or column | Holds |
|---|---|
| `taken_course` (user_id, course_code) | Courses checked off as taken, e.g. "BMIS 331" |
| `planned_course_code` (plan_id, course_code) | Courses picked for next term |
| `next_term_plan.studying_in_florence` | The Florence checkbox (default false) |
| `favorite_schedule_crn` (favorite_schedule_id, crn) | The sections in each favorite schedule |

- **Program ids:** `student_profile.major` and `student_program.name` now hold program ids from `programs.csv`.
- **RLS:** every new table has Row Level Security that lets a student reach only their own rows.
- **Undo:** `001_real_gonzaga_data_rollback.sql` undoes the migration.
- **Diagrams and SQL:** see [architecture/erd.md](../architecture/erd.md), `schema.sql` and `policies.sql`.

## Decisions already made
- **CSV files are the source of truth.** The app reads them as delivered and never edits them. Updating the data means replacing a file, running `npm run check-data` and `npm test`, then deploying.
- **Fail loudly.** A requirement or section with an unknown course code stops loading with a list of problems, because a quietly wrong checklist is worse than an error.
- **Load once, look up by code.** The browser indexes everything by course code and CRN instead of searching lists, so the checklist and schedule builder stay fast with 3,891 courses (NFR-2).
- **Save by course code and CRN.** The old per-student copies of courses, sections and requirements couldn't hold the real data. Online sections have no times, some CRNs meet twice, credits can be 0, and requirement groups aren't limited to four names. The migration only adds tables and a column, so the app on `main` kept working until the merge.
- **Default to what a business student can take.** Sections are main campus and undergraduate unless the student checks "studying in Florence"; then only Florence sections are shown.
- **One CRN is one section,** even when it meets at two different times. Every meeting must fit the limits and avoid overlaps.
- **Sections with no set time never conflict.** They're listed under the calendar.
- **Prerequisites:**
  - A course whose prerequisites look unmet can't be picked, and its row says "Needs <course>".
  - A prerequisite marked "may be taken concurrently" counts if it's picked for the same term.
  - "See Zagweb" prerequisites can't be checked, so the app only warns: "Check prerequisites in Zagweb".
  - Equivalent courses count for prerequisites too (HONS 260 for ACCT 260).
- **Never invent times.** A needed course with no Spring 2027 section stays in the list, labeled "Not offered Spring 2027", so the student knows to plan it for another term.
- **Count a course once.** A course that fits two groups is listed once in "Still needed", and the double-counting rules decide where it counts:
  - R5: Broadening isn't needed with two or more concentrations.
  - R6: a concentration course can't also be the Broadening or International/Experiential course.
  - R7: at most one course counts for two concentrations, and none with International Business.
  - R9: at most 6 credits shared with a minor.
  - R10: MIS + Business Analytics takes BMIS 443 instead of BMIS 302.
  - R11: at most 6 credits from one department.
  - R12: no upper-division sharing with the Sustainability minor.
- **Equivalents count both ways.** Checking off BMIS 331 (legacy) satisfies BMIS 301. A cross-listed course (BFIN 367 / ACCT 367) counts for either.
- **TEXT groups are shown, not auto-checked,** with two exceptions:
  - Business Administration's "Concentration" group is Complete once a concentration is picked, and lists the picked concentrations by name.
  - Broadening is "Not needed" with two or more concentrations (R5).
- **No seat counts.** This is a planning tool, and seats change hourly.
- **One catalog note instead of per-program badges.** `verify_status` is kept in `programs.csv` but not shown.
- **At most 2,000 schedules.** With real section counts a plan can have millions of combinations, so the builder stops at 2,000 and says so. Sections at the same times are tried once.

## Considered and rejected
- **Copying the catalog into the database for each student (the v1 Lab 6 design):** 3,891 courses and 2,206 sections per student is wasteful, and the old tables couldn't represent untimed or multi-meeting sections.
- **One shared catalog table in Supabase:** would let the data change without a deploy, but adds a database read on every visit. The data changes once a term, so files deployed with the app are simpler.
- **Hard-coding programs in components:** would go out of date with the next catalog.
- **Showing every campus and graduate sections:** a business undergraduate can't take most of them, and they would crowd the lists.
- **Blocking "See Zagweb" courses:** the student may well meet the prerequisite; the app just can't tell.
- **A "Verify with your advisor" badge on each program:** looked like a warning about the app, not the program. Replaced with one catalog note.

## Out of scope
- Requirements outside the School of Business, including the university core. Students add core classes such as PHIL 201 with the course search, and they're scheduled like any other course, but nothing checks them off a core list.
- Seat counts, waitlists, and registration (FR-10).
- Terms other than Spring 2027, and term-by-term planning.
- Grades: the app trusts the student's check-offs and doesn't check minimum grades in prerequisites.
- Corequisites (not checked).

## Open questions
- NFR-3 asks for the data's date to be shown. Should the app say "Class times from Gonzaga's class search, December 10, 2026"?
- How often should the sections file be refreshed before registration, and who does it?
- Should "Not offered Spring 2027" courses rank lower in "Still needed", or move to their own list?
- Should the university core be added when its requirements are available as data?
- Is "only Florence sections" right for Florence students, or do some take online main-campus sections too?
