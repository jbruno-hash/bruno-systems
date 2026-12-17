# Sign-in and saving with Supabase, spec

## Intent
For students who plan on more than one device, or come back days later. v1 saved everything in one browser's localStorage, so a student lost their checklist, picks and favorites when they:
- switched computers;
- used a private window;
- cleared their browser data.

This feature adds email-and-password accounts and saves the student's data in a Supabase database. Their plan follows them to any device, and Row Level Security keeps each student's data private (FR-13, NFR-4). See [requirements](../discovery/requirements.md).

Built in Lab 6 (commit `6234548`). Since the real Gonzaga data ([real-data-spec.md](real-data-spec.md), 2026-12-17), courses, picks and favorites are saved by course code and CRN.

## Stories and acceptance criteria
See [specs/user-stories.md](user-stories.md):
- S5 (FR-13, NFR-4): Sign in and keep my plan on any device (new)

## Screens and flow
- **Sign-in screen:** shown in place of every page until the student is signed in (`components/AuthGate.tsx`, which wraps every page in `app/layout.tsx`).
  - Email and password, with "Sign in".
  - The link "New here? Create an account" switches to "Create an account" (password at least 6 characters).
  - Under the heading: "Your schedule is saved to your account, so it's there on any device."
- **While checking:** "Checking sign-in…", then "Loading your schedule…" while the course list and the student's data load.
- **Header,** once signed in:
  - the student's email, which shows "Saving…" while changes are being saved;
  - "Start over";
  - "Sign out".
- **Everything else:** unchanged. The setup wizard and results screen read and write the same `AppData` as in v1. Only where it's saved changed.

## Data
The student's data is saved in Supabase Postgres. The tables are in [architecture/schema.sql](../architecture/schema.sql), and the ER diagram is in [architecture/erd.md](../architecture/erd.md).

| Table | Holds | One per |
|---|---|---|
| `student_profile` | year, graduation term, major (a program id), wizard step, setup done | student |
| `student_program` | each concentration and minor (kind, program id) | program picked |
| `taken_course` | each course checked off as taken | course |
| `next_term_plan` | credit target, term, studying in Florence | student |
| `planned_course_code` | each course picked for next term | course |
| `time_limit` | kind (hard or soft), days, start and end time, label | limit |
| `favorite_schedule` | name and term of each starred schedule | favorite |
| `favorite_schedule_crn` | the CRN of each section in a favorite | section |

- **Ownership:** every row has `user_id`, which points to Supabase Auth's `auth.users`. Deleting a user deletes their rows.
- **Not saved in the database:**
  - Schedules: they're rebuilt from the saved inputs.
  - The course catalog: it comes from the CSV files ([real-data-spec.md](real-data-spec.md)).
  - Courses typed in by hand ("Add another course"): these stay in the browser's localStorage, one list per signed-in student (key `my-schedule:manual-courses:<user id>`).
- **Unused tables:** `course`, `section`, `requirement`, `requirement_course`, `taken_requirement`, `planned_course` and `favorite_schedule_section` are from before 2026-12-17 and are no longer used.

## Decisions already made
- **Email and password with Supabase Auth.** No university login, so the app never sees the student's Gonzaga account or transcript (NFR-4). Supabase sends the confirmation email for a new account.
- **The browser talks to Supabase directly,** with the publishable key. Row Level Security is what keeps data private, so there's no server code for saving:
  - Every table has RLS turned on, with four policies (select, insert, update, delete) that allow only rows where `user_id = auth.uid()` ([architecture/policies.sql](../architecture/policies.sql)).
  - Signed-out visitors (`anon`) get no access at all.
- **The secret key never reaches the app.** `lib/supabase.ts` refuses to start if the key in `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is a secret or service-role key, and says so without printing it. Keys live only in `app/.env.local` (git-ignored) and Vercel's environment variables.
- **Save every change right away, in the background, in order.**
  - `updateData()` redraws the screen at once, then saves only the parts that changed (`state/remote.ts`).
  - A list is saved by deleting the student's old rows and inserting the new list.
  - Saves run one after another, so a later change can't be overwritten by an earlier one.
- **Load once after sign-in.** `loadForUser()` loads the course catalog first, then the student's tables in one round of queries. A saved major, concentration or minor that isn't in `programs.csv` is dropped, and the student goes back to the Program step (`cleanLoadedData`). A favorite's section whose CRN isn't in the sections file is skipped.
- **Sign out waits for saving.** "Sign out" finishes the last save first, then signs out. The data in memory is forgotten; what's saved stays saved.
- **"Start over" deletes the student's rows** after asking "Start over? This clears everything you've entered."
- **Database changes are written as migration files** in `architecture/migrations/`, each with a rollback file, and run by the student in the Supabase SQL editor. `schema.sql` and `policies.sql` are kept matching the real database.

## Considered and rejected
- **Keeping localStorage only (v1):** data didn't follow the student and was lost when browser data was cleared.
- **Sign in with the university account:** privacy and access risk (NFR-4), and it needs the university's approval.
- **Saving through the app's own server routes:** one more place to check sign-in and write code, with no extra safety, since RLS already limits each query to the student's own rows.
- **A "Save" button:** students expect their answers to stick, and forgetting to save would lose work.
- **Storing the whole `AppData` as one JSON value:** simpler, but the tables can't be queried, checked or protected column by column, and the course asks for a normalized design (see [architecture/erd.md](../architecture/erd.md)).

## Out of scope
- Password reset from the app (Supabase's email flow can be added later).
- Signing in with Google or another provider.
- Sharing a plan with an advisor (FR-9).
- Using the app without signing in.
- Saving courses typed in by hand to the database.

## Open questions
- Should hand-added courses move to the database so they follow the student too?
- Should signed-out visitors be able to try the app before creating an account?
- Should "Start over" offer an undo, now that it deletes rows in the database?
- When should the unused v1 tables be dropped (a migration 002)?
