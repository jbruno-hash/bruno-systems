# Data Flow: My Schedule

How data moves through the app, traced through the actual code. Snapshot taken 2026-12-17, with Supabase sign-in and storage (Lab 6) and Gonzaga's real course data (PR #15).
The first version (2026-11-29), when everything was saved in localStorage, is in git history.
All paths are relative to `app/src/`. The big picture is in [`diagram.md`](diagram.md).

## Key terms

- **Render**: React running a component function to work out what should be on screen.
- **Hydration**: the browser takes the plain HTML the server sent and attaches the React code to
  it, so buttons start working.
- **State**: the data the app is holding right now (the student's answers).
- **Store**: this app's single shared copy of the state, in `state/store.ts`. Every page reads from
  it and writes to it.
- **Supabase**: the hosted service that runs the app's Postgres database and its sign-in (Supabase
  Auth).
- **Session**: proof that a student signed in. Supabase keeps it in the browser's localStorage and
  sends it with every database request.
- **Row Level Security (RLS)**: rules inside the database (`architecture/policies.sql`) that let a
  signed-in student read and change only rows whose `user_id` is their own.
- **Catalog**: the course data (courses, programs, requirements, equivalents, rules, Spring 2027
  sections). Read-only, from CSV files, the same for every student.

## The one idea to hold onto

All the student's data still lives in **one JavaScript object** of type `AppData`
(`state/appData.ts`), the same as in v1. What changed is where it's saved:

| Where | What it is | Lifetime |
|---|---|---|
| `current` variable in `state/store.ts` | The in-memory copy every component reads | Until the tab closes or reloads, or the student signs out |
| Supabase tables (`student_profile`, `taken_course`, `next_term_plan`, ...) | The saved copy, one row per item, each with the student's `user_id` | Until the student clicks "Start over" or their account is deleted |
| `localStorage["my-schedule:manual-courses:<user id>"]` | Only the courses typed in by hand | Until the browser data is cleared |
| `DEFAULT_DATA` in `state/appData.ts` | The blank "fresh start" values | Built into the code |

Every change still goes through **one function, `updateData()`**. It updates `current`, tells
every component on screen to redraw, and then **saves only the parts that changed to Supabase, in
the background**:

```
 component  ──updateData(change)──▶  store.ts: current = {...current, ...change}
                                          │
                                          ├──notify()──────▶ every component using useAppData() redraws (right away)
                                          │
                                          └──enqueue(backend.save(prev, next))
                                                  │   (state/remote.ts; one save at a time, in order)
                                                  └──▶ Supabase: delete + insert / upsert the changed tables
                                                         RLS: only rows with user_id = this student
```

The screen never waits for the database. While saves are running, the header shows **"Saving…"**
in place of the student's email.

---

## 1. When a student first opens the app

The student types the site's address and lands on `/`.

**On the server (Vercel)**

1. Next.js matches `/` to `app/page.tsx` and wraps it in `app/layout.tsx`.
2. `RootLayout` places `<AppHeader />` at the top and wraps the page in **`<AuthGate>`**
   (`components/AuthGate.tsx`). Every page sits inside it.
3. The server pre-renders the first HTML. It can't see the student's session (that's in the
   browser), so it sends a page that says **"Checking sign-in…"**, plus the JavaScript.

**In the browser**

4. Hydration runs. `AuthGate` calls `configProblem()` (`lib/supabase.ts`). If
   `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is missing, or the key is a
   secret key, it shows what to fix and stops. It never shows the key.
5. `AuthGate` calls `getSupabase().auth.onAuthStateChange(...)`. Supabase reads the saved session
   from localStorage and reports right away:
   - **Nobody signed in**: `AuthGate` shows `SignInForm` instead of the page.
   - **Signed in**: continue to step 8.
6. **Signing in** (`components/SignInForm.tsx`): the student enters their email and password and
   clicks "Sign in". `auth.signInWithPassword()` sends them to Supabase Auth
   (`POST https://<project>.supabase.co/auth/v1/token?grant_type=password`). A wrong password
   shows Supabase's message on the form. "Create an account" calls `auth.signUp()` instead.
7. On success, Supabase saves the session in localStorage and `onAuthStateChange` fires again with
   the student's `id` and email.
8. `AuthGate` calls **`loadForUser(id, email)`** in `state/store.ts`. The page shows
   **"Loading your schedule…"**.
9. `loadForUser()` first calls **`ensureCatalog()`** (`data/catalogClient.ts`):
   - It sends **`GET /api/catalog`** to the app's own server, once per visit.
   - On the server, `app/api/catalog/route.ts` calls `loadCatalogFromDisk()` (`data/loadFromDisk.ts`).
     That reads the six CSV files in `app/data/gonzaga_business_data/`, checks them
     (`data/validateCatalog.ts`), and keeps the result in memory until the server restarts.
     A requirement or section with an unknown course code makes it answer **500** with the list
     of problems.
   - The browser gets about 2 MB of JSON (about 156 KB compressed) and calls `setCatalog()`
     (`data/catalog.ts`), which indexes it by course code and CRN.
10. Then it calls **`backend.load(id)`** (`state/remote.ts`). That sends **8 queries at once** to
    Supabase, each with the session token:
    `student_profile`, `student_program`, `taken_course`, `next_term_plan`,
    `planned_course_code`, `time_limit`, `favorite_schedule`, `favorite_schedule_crn`.
    RLS returns only this student's rows. A brand-new student gets no rows, which means blank
    data.
11. `state/dbMapping.ts` turns the rows back into one `AppData`. Favorites are rebuilt from their
    CRNs with the catalog (`sectionByCrn`). The hand-added courses come from localStorage
    (`loadManualCourses()`).
12. **`cleanLoadedData()`** (`lib/setupChecks.ts`) drops a saved major, concentration or minor
    that isn't in `programs.csv` (and sends the student back to the Program step if their major is
    gone).
13. `current` is set, `userId` is remembered (saving is now on), and the status becomes `ready`.
    `AuthGate` shows the page.
14. `Home` (`app/page.tsx`) reads `setupDone` and sends the student on:
    `router.replace(setupDone ? "/results" : "/setup")`. The wizard opens at the saved
    `wizardStep`.

If step 9 or 10 fails, `AuthGate` shows **"Couldn't load your schedule."** with the reason and a
**Try again** button that runs `loadForUser()` again.

---

## 2. The main action: "Build my schedule →"

The app's main job is turning the student's answers into ranked schedules. That happens when they
click **"Build my schedule →"** on step 5 (Limits) of the setup wizard.

### 2a. Before the click: answers are saved as the student types

There is no single "submit" that saves everything at once. Each step saves every change
immediately. The `*StepBody` functions in `components/wizard/steps.tsx` connect each form to the
store:

| Step | Component | Saves with | Supabase table(s) written |
|---|---|---|---|
| 1. Year | `YearStepBody` → `YearStep` | `updateData({ profile: p })` | `student_profile` (upsert) |
| 2. Program | `ProgramStepBody` → `ProgramStep` | `updateData({ profile: p })` | `student_profile`; `student_program` (delete + insert) |
| 3. Checklist | `ChecklistStepBody` → `ChecklistStep` | `updateData({ taken: t })` | `taken_course` (delete + insert) |
| 4. Next term | `NextTermStepBody` → `NextTermStep` | `updateData({ plan: p })`; "Add another course" also updates `manualCourses` | `next_term_plan` (upsert), `planned_course_code` (delete + insert); hand-added courses go to localStorage |
| 5. Limits | `LimitsStepBody` → `LimitsStep` | `updateData({ limits: l })` | `time_limit` (delete + insert) |

How a save works (`save()` in `state/remote.ts`):
- It compares the data before and after the change, and writes only the tables whose part
  changed.
- A single row (profile, plan) is **upserted**: inserted, or updated if it's already there.
- A list (programs, taken courses, picked courses, limits, favorites) is saved by **deleting the
  student's old rows and inserting the new list**.
- `enqueue()` in `store.ts` runs saves **one at a time, in order**, so a slow save can't land
  after a newer one.
- If a save fails, a red bar shows the error and "Your last change may not be saved; reload to
  see what is." with a Dismiss button.

Clicking **Next →** on steps 1 to 4 calls `goTo(stepNumber + 1)`, which saves
`updateData({ wizardStep: n })` to `student_profile`. A student who closes the tab, or signs in
on another device, comes back to the same step.

### 2b. The click

15. The student clicks **"Build my schedule →"**. This is the same button as "Next →"; its label
    changes on the last step. It calls `next()` in `app/setup/page.tsx`.
16. `next()` calls `problemsNow(accepted)`, which runs the current step's `check` with
    **`getData()`** (a fresh read). Step 5's check needs at least one picked course: otherwise
    "Pick at least one course for next term." appears and nothing else happens.
17. With no problems, `next()` runs:
    ```ts
    updateData({ setupDone: true });
    router.push("/results");
    ```
18. **`updateData({ setupDone: true })`** sets `current`, redraws, and queues a save that
    upserts `student_profile` with `setup_done = true`. **This is the moment it's saved**, in the
    background, while the page is already moving on.
19. **`router.push("/results")`** moves to the results page without a full reload. Next.js fetches
    the page's structure (`GET /results?_rsc=…`), which never contains the student's data.
    `current` is still in memory.

### 2c. Back to the screen: building the schedules

20. `ResultsPage` (`app/results/page.tsx`) calls `useAppData()` and gets `current`. If
    `setupDone` is false, it sends the student back with `router.replace("/setup")`.
21. It builds the schedules **in the browser**:
    ```ts
    const schedules = useMemo(
      () => buildRankedSchedules(plan.pickedCourseCodes, limits, florence),
      [plan.pickedCourseCodes, limits, florence]);
    ```
22. **`buildRankedSchedules()`** in `lib/scheduler.ts`:
    1. **`buildSchedules()`** tries sections course by course. For each course,
       **`allowedSections()`** gets its sections from the catalog with `sectionsFor()`:
       main campus and undergraduate, or Florence when `studyingInFlorence` is true. It drops
       any that break a **hard** ("Never") limit, unless it's the course's only section.
       Sections at identical times are tried once. A section is added only if it doesn't
       overlap one already chosen (`sectionsOverlap()`, `lib/time.ts`), checking every meeting
       of a CRN. It stops at `MAX_SCHEDULES` (2,000).
    2. **`toSchedule()`** counts the **soft** ("Prefer") limits each one misses and notes
       only-section exceptions.
    3. **`rankSchedules()`** sorts them, fewest misses first.
23. The page draws them:
    - `SummaryBar` at the top.
    - `ScheduleBrowser` with `WeekCalendar` and `SectionPanel`, or `NoFit` if nothing fits.
    - `FavoritesList` and `Sidebar` on the left.
    - **`HolidaysInTerm`** below the calendar, which sends `GET /api/holidays?year=2027`
      ([specs/holidays-spec.md](../specs/holidays-spec.md)).

### What is and isn't saved

- **Saved to Supabase**: the student's *inputs*: profile (year, graduation term, major,
  `wizardStep`, `setupDone`), concentrations and minors, taken courses, next-term plan (credit
  target, picked courses, Florence), limits, and favorites (as lists of CRNs).
- **Saved in this browser only**: courses typed in with "Add another course" (`manualCourses`).
- **Not saved**: the **schedules themselves**. They're rebuilt from the inputs each time.
- **Never saved by the app**: the catalog. It's read from the CSV files by `/api/catalog`.

### Other actions that use the same loop

Every other change follows the same `updateData()` → redraw → `save()` path:

- **Star a schedule**: `toggleStar` in `components/results/ScheduleBrowser.tsx` updates
  `favorites`. The save deletes the student's `favorite_schedule` rows (their
  `favorite_schedule_crn` rows go too, by cascade) and inserts one row per favorite plus one CRN
  row per section.
- **Quick edit from the sidebar**: `components/results/QuickEdit.tsx` saves `plan`, `taken`,
  `limits` and `manualCourses` together; the results page rebuilds the schedules.
- **"Change courses" / "Change time limits" from `NoFit`**: saves `wizardStep`, then goes to
  `/setup`.
- **AI limits helper** (step 5 and the Preferences pop-up): `POST /api/parse-limits` sends the
  student's words to Claude from the server ([specs/ai-feature.md](../specs/ai-feature.md)).
  Nothing is saved until the student accepts the limits; then it's an ordinary
  `updateData({ limits })`.
- **"Start over"** in `components/AppHeader.tsx`: after "Start over? This clears everything
  you've entered.", `resetData()` sets `current = DEFAULT_DATA`, clears the hand-added courses
  from localStorage, and queues `clear()`, which deletes the student's rows from six tables
  (the other two go by cascade).
- **"Sign out"** in `components/AppHeader.tsx`: waits for `whenSaved()` (the last save), then
  `auth.signOut()`. `AuthGate` sees no session, `signedOut()` forgets `current`, and the sign-in
  form appears. The saved data stays in Supabase.

---

## Network requests you'll see in DevTools

Open DevTools (`F12`), go to **Network**, and filter to **Fetch/XHR**. Signing in and clicking
through setup and results on `bruno-systems.vercel.app` shows requests like these:

| Request | Goes to | Caused by |
|---|---|---|
| `token?grant_type=password` | Supabase Auth (`<project>.supabase.co/auth/v1/`) | "Sign in" in `SignInForm` |
| `token?grant_type=refresh_token` | Supabase Auth | Supabase renewing the session now and then |
| `catalog` | This app (`/api/catalog`) | `ensureCatalog()`, once per visit |
| `student_profile?select=…`, `taken_course?select=…`, ... (8 at once) | Supabase database (`<project>.supabase.co/rest/v1/`) | `backend.load()` after sign-in |
| `taken_course?user_id=eq.…` (DELETE), then `taken_course` (POST) | Supabase database | Saving a list after a change |
| `student_profile?on_conflict=user_id` (POST) | Supabase database | Saving the profile (upsert) |
| `parse-limits` (POST) | This app (`/api/parse-limits`) | "Fill in for me" |
| `holidays?year=2027` | This app (`/api/holidays`) | The results screen opening |
| `setup?_rsc=…`, `results?_rsc=…`, `?_rsc=…` | This app (Vercel) | Next.js's router moving between pages or prefetching them |

What they tell you:

- **The student's data does go over the network now**, to Supabase and back, over HTTPS, with the
  session token. Each database request carries an `Authorization: Bearer …` header. Supabase checks
  that token, and RLS limits the query to that student's rows.
- **The publishable key is visible** in the `apikey` header. That's expected and safe: on its own
  it can't read anything, because every table's RLS requires a signed-in user and only returns
  their rows. The secret key never appears.
- **The browser never contacts Anthropic or Nager.Date.** Those calls happen on Vercel's server,
  behind `/api/parse-limits` and `/api/holidays`, so the Anthropic key stays on the server.
- **The `?_rsc=` requests** are small page-structure payloads from Next.js's router. They never
  carry the student's answers. **304** means the cached copy was still good.

**Not part of the app:** requests from browser extensions (for example Loom) can show up too.
Look for `bruno-systems.vercel.app` or `supabase.co` to tell the app's requests apart.

---

## 3. Where data is stored today

| Data | Where it lives | Who can see it |
|---|---|---|
| Student's answers, favorites, wizard progress | Supabase Postgres, 8 tables, rows with their `user_id` | Only that student when signed in (RLS); the project owner in the Supabase dashboard |
| Courses typed in by hand | `localStorage["my-schedule:manual-courses:<user id>"]` | Only this browser |
| Sign-in session | localStorage, saved by Supabase (`sb-<project>-auth-token`) | Only this browser |
| The same data while the tab is open | `current` in `state/store.ts` (memory) | Only this tab |
| Course catalog, sections, requirements | CSV files in `app/data/gonzaga_business_data/`, deployed with the app and served by `/api/catalog` | Everyone (it's public catalog data) |
| Schedules | Not stored; rebuilt by `buildRankedSchedules()` | n/a |
| Holidays | Not stored; fetched each time | n/a |
| Keys | `app/.env.local` and Vercel environment variables | The developer only (the publishable key also reaches the browser, by design) |

You can see the saved data yourself in the Supabase dashboard, under **Table Editor**. Each row's
`user_id` matches the student's id under **Authentication → Users**.

### What is lost if the student clears their browser data

Clearing "cookies and site data" deletes localStorage, so the student loses:

- **Their sign-in session**: they have to sign in again.
- **Courses typed in by hand**: these are the only answers kept in the browser.

**Not lost**: everything else (profile, programs, checklist, next-term plan, limits, favorites,
place in the wizard). It's in Supabase and loads again after signing in.

### Moving between devices

Signing in on another computer, phone or browser loads the same data from Supabase, except the
hand-added courses, which stay on the browser where they were typed. Private or incognito windows
work too; the student just has to sign in each time.

### Ways data is deleted or not saved

- **"Start over"** deletes the student's rows on purpose.
- **A failed save** (no internet, Supabase down) leaves the screen showing the change but the
  database without it, and the red error bar says so. Reloading shows what was actually saved.
- **Signing out right after a change** waits for the save to finish first, so it isn't lost.
- **Deleting a user** in Supabase Auth deletes all their rows (`on delete cascade` on every
  table's `user_id`).
- **A newer catalog** that drops a program or CRN: `cleanLoadedData()` drops the unknown program,
  and a favorite's section with an unknown CRN is skipped when loading.
