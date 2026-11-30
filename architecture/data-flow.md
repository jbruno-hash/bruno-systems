# Data Flow: My Schedule (v1)

How data moves through the app, traced through the actual code. Snapshot taken 2026-11-29.
All paths are relative to `app/src/`.

## Key terms

- **Render**: React running a component function to work out what should be on screen.
- **Hydration**: the browser takes the plain HTML the server sent and attaches the React code to
  it, so buttons start working.
- **State**: the data the app is holding right now (the student's answers).
- **localStorage**: a small storage area built into every browser. It keeps text under a name (a
  "key") between visits, but only on that one browser on that one computer.
- **Store**: this app's single shared copy of the state, in `state/store.ts`. Every page reads from
  it and writes to it.

## The one idea to hold onto

All the student's data lives in **one JavaScript object** of type `AppData`
(`state/appData.ts`). It has three copies:

| Where | What it is | Lifetime |
|---|---|---|
| `current` variable in `state/store.ts` | The in-memory copy every component reads | Until the tab closes or reloads |
| `localStorage["my-schedule:v1"]` | The same object saved as JSON text | Until the browser data is cleared |
| `DEFAULT_DATA` in `state/appData.ts` | The blank "fresh start" values | Built into the code |

Every change goes through **one function, `updateData()`**. It updates `current`, saves it to
localStorage, and tells every component on screen to redraw. There is no server or database in
this path.

```
 component  ──updateData(change)──▶  store.ts: current = {...current, ...change}
                                          │
                                          ├──saveData()──▶ localStorage["my-schedule:v1"]
                                          │
                                          └──notify()───▶ every component using useAppData() redraws
```

---

## 1. When a user first loads the app

The student types the site's address and lands on `/`.

**On the server (Vercel)**

1. Next.js matches `/` to `app/page.tsx` and wraps it in `app/layout.tsx`.
2. `RootLayout` (in `layout.tsx`) is a Server Component. It sets the page title "My Schedule"
   (`metadata`), loads the Geist fonts, and places `<AppHeader />` above the page.
3. `Home` (in `app/page.tsx`) is a client component (`"use client"`), but Next.js still pre-renders
   it once on the server to make the first HTML. The server cannot see the student's
   localStorage, so:
   - `useAppData()` calls React's `useSyncExternalStore` with a **server snapshot** of
     `() => DEFAULT_DATA`. The server sees blank data, so `setupDone` is `false`.
   - `useHydrated()` returns `false` on the server.
4. The server sends HTML that just says **"My Schedule · Planning Spring 2027 / Opening…"**, plus
   the JavaScript files for the page.

**In the browser**

5. The browser shows that HTML right away, then downloads the JavaScript and **hydrates**. During
   hydration React still uses the server snapshot (`DEFAULT_DATA`), so the screen matches what the
   server sent. This avoids a mismatch error.
6. After hydration, React switches to the browser snapshot:
   - `useHydrated()` now returns `true`.
   - `useAppData()` calls `getData()` in `state/store.ts`. Because `current` is still `null`,
     `getData()` calls `loadData(browserStorage())`.
7. `browserStorage()` calls `safeLocalStorage()`, which returns `window.localStorage`, or
   `undefined` if the browser blocks it (some private-browsing settings throw an error just for
   touching localStorage).
8. `loadData()` in `state/appData.ts` reads `localStorage.getItem("my-schedule:v1")`:
   - **Nothing saved** (a true first visit): returns `DEFAULT_DATA`.
   - **Saved text found**: runs `JSON.parse`, checks `version === 1`, and fills any missing fields
     from `DEFAULT_DATA`. It also drops damaged favorites so the results screen can't break.
   - **Damaged text, wrong version, or blocked storage**: the `try/catch` returns `DEFAULT_DATA`
     instead of crashing.
9. The result is kept in `current`, so later reads skip localStorage.
10. `subscribe()` adds this component as a listener and also listens for the browser's `storage`
    event. If the student has the app open in two tabs, a change in one shows up in the other.
11. The `useEffect` in `Home` now runs with `hydrated === true`:
    `router.replace(setupDone ? "/results" : "/setup")`.
    - **First-time student**: `setupDone` is `false`, so they go to **`/setup`**.
    - **Returning student who finished setup**: they go straight to **`/results`**.

    It uses `replace`, not `push`, so the "Opening…" page doesn't stay in the Back button history.

    **This redirect is a network request.** Next.js's router doesn't reload the whole page. It
    fetches just the new page's **React Server Component (RSC) payload** from Vercel. That's a
    small description of the page, asked for with `?_rsc=` on the end of the address. In DevTools
    it appears as `setup?_rsc=…` or `results?_rsc=…`. Next.js may also **prefetch** pages early
    (download them in case they're needed), such as `<Link href="/">` in
    `components/AppHeader.tsx`, which appears as `?_rsc=…`. These payloads hold page structure
    only, never the student's data, because the server can't see localStorage.

12. On `/setup` (`app/setup/page.tsx`), `SetupPage` reads `data.wizardStep` (1 for a new student)
    and picks the matching step from `STEPS` in `components/wizard/steps.tsx`. Step 1 is
    `YearStepBody`, which renders `YearStep`.

Why wait for `hydrated`? Without it, step 11 would run while `setupDone` still had the blank
server value, and a returning student would be wrongly sent back to setup.

---

## 2. The main action: "Build my schedule →"

The app's main job is turning the student's answers into ranked schedules. That happens when they
click **"Build my schedule →"** on step 5 (Limits) of the setup wizard.

### 2a. Before the click: answers are saved as the student types

There is no single "submit" that saves everything at once. Each step saves every change
immediately. The `*StepBody` wrapper functions in `components/wizard/steps.tsx` connect each form
to the store:

| Step | Component | Saves with |
|---|---|---|
| 1. Year | `YearStepBody` → `YearStep` | `updateData({ profile: p })` |
| 2. Program | `ProgramStepBody` → `ProgramStep` | `updateData({ profile: p })` |
| 3. Checklist | `ChecklistStepBody` → `ChecklistStep` | `updateData({ taken: t })`; `addManual` / `removeManual` also update `manualCourses` and `plan` |
| 4. Next term | `NextTermStepBody` → `NextTermStep` | `updateData({ plan: p })` |
| 5. Limits | `LimitsStepBody` → `LimitsStep` | `updateData({ limits: l })` |

Each of these goes through the `updateData()` loop shown above, so the answers are already in
localStorage before the student clicks anything. Clicking **Next →** on steps 1 to 4 calls
`goTo(stepNumber + 1)`, which saves `updateData({ wizardStep: n })`. That way a student who
closes the tab comes back to the same step.

### 2b. The click

13. The student clicks **"Build my schedule →"**. This is the same button as "Next →"; its label
    changes when `isLast` is true. It calls `next()` in `app/setup/page.tsx`.
14. `next()` calls `problemsNow(accepted)`. That calls the current step's `check` with
    **`getData()`** (a fresh read, not the possibly stale `data` from the last render). Step 5's
    check, in `STEPS` in `steps.tsx`, is:
    `data.plan.pickedCourseCodes.length === 0 ? "Pick at least one course for next term." : null`
    - **A problem is found**: `setTriedNext(true)` makes the message appear through
      `ProblemList`, and the function stops. Nothing new is saved.
    - **No problem**: continue.
15. Because `isLast` is true, `next()` runs:
    ```ts
    updateData({ setupDone: true });
    router.push("/results");
    ```
16. **`updateData({ setupDone: true })`** in `state/store.ts`:
    - `getData()` returns `current`.
    - `current = { ...data, setupDone: true }` makes a new object with that one field changed.
    - **`saveData(browserStorage(), current)`** in `state/appData.ts` runs
      `localStorage.setItem("my-schedule:v1", JSON.stringify(current))`. **This is the moment the
      data is saved.** If storage is blocked or full, `saveData` returns `false` instead of
      crashing. The app keeps working for this visit, but nothing will be remembered.
    - `notify()` calls every listener so components using `useAppData()` redraw.
17. **`router.push("/results")`** moves to the results page without a full reload. The router
    sends **`GET /results?_rsc=…`** to Vercel for the results page's RSC payload, or uses a copy it
    already prefetched or cached. The response is a 200, or a 304 if the cached copy is still good.
    It contains only page structure. **The student's data does not go with it.** It was already
    saved locally in step 16. Because there's no full reload, `current` is still in memory, and the
    next read doesn't touch localStorage.

### 2c. Back to the screen: building the schedules

18. `ResultsPage` (`app/results/page.tsx`) calls `useAppData()` and gets `current`, the same
    object just saved. It takes out `plan` and `limits`.
19. Its `useEffect` double-checks `data.setupDone`. If setup isn't finished, it sends the student
    back with `router.replace("/setup")`.
20. It builds the schedules:
    ```ts
    const schedules = useMemo(
      () => buildRankedSchedules(plan.pickedCourseCodes, limits),
      [plan.pickedCourseCodes, limits]);
    ```
    `useMemo` keeps the result and rebuilds only when the picked courses or limits change.
21. **`buildRankedSchedules()`** in `lib/scheduler.ts` does the work in three steps:
    1. **`buildSchedules(courseCodes, limits)`** starts with one empty schedule. For each picked
       course, it tries every section from **`allowedSections()`**, which gets the sections from
       `sectionsFor()` in `data/sections.ts` and drops any that break a **hard** ("Never") limit,
       unless it is the course's only section. A section is added only if
       `blocksOverlap()` (from `lib/time.ts`) says it doesn't clash with sections already chosen.
       The result is every combination that fits.
    2. **`toSchedule()`** turns each combination into a `Schedule`. It counts the **soft**
       ("Prefer") limits each one misses using `missedPreferences()`, and notes only-section
       exceptions using `onlySectionExceptions()`.
    3. **`rankSchedules()`** sorts them with the fewest misses first. Ties go to the schedule whose
       last class of the week ends earliest (`latestEnd()`).
22. The page draws the result:
    - `SummaryBar` shows credits and limits at the top.
    - If at least one schedule fits, `ScheduleBrowser` shows them one at a time on `WeekCalendar`,
      next to the text "N schedules fit, best first".
    - If none fit, `NoFit` explains why, using `explainNoFit()`.
    - The left side shows `FavoritesList` and `Sidebar`.

### What is and isn't saved

- **Saved**: the student's *inputs*: `profile`, `taken`, `plan`, `limits`, `manualCourses`,
  `wizardStep`, `setupDone`, and `favorites`.
- **Not saved**: the **schedules themselves**. They are rebuilt from the inputs by
  `buildRankedSchedules()` each time the results page opens. That is cheap, and it means the list
  is always current with the latest courses and limits.
- **Course catalog**: never saved by the app. `COURSES` and `SECTIONS` (`data/sections.ts`) and
  `REQUIREMENTS` (`data/program.ts`) are written into the code and sent to the browser as part of
  the JavaScript.

### Other actions that use the same loop

Every other change follows the same `updateData()` → `saveData()` → `notify()` path:

- **Star a schedule**: `toggleStar` in `components/results/ScheduleBrowser.tsx` calls
  `updateData((d) => ({ favorites: toggleFavorite(d.favorites, current) }))`.
- **Quick edit from the sidebar**: `components/results/QuickEdit.tsx` saves `plan`, `taken`,
  `limits`, and `manualCourses` together. The `useMemo` in `ResultsPage` sees new values and
  rebuilds the schedules.
- **"Change courses" / "Change time limits" from `NoFit`**: `openStep()` saves
  `updateData({ wizardStep: 4 })` or `5`, then calls `router.push("/setup")`.
- **"Start over"** in `components/AppHeader.tsx`: after `window.confirm`, `resetData()` calls
  `clearData()`, which removes the localStorage key, then sets `current = DEFAULT_DATA`.

---

## Network requests you'll see in DevTools

Open DevTools (`F12`), go to **Network**, and filter to **Fetch/XHR**. On the live app at
`bruno-systems.vercel.app`, clicking through setup and results shows about 10 requests like these:

| Request | Status | Size | Caused by |
|---|---|---|---|
| `setup?_rsc=…` | 200 or 304 | 57 B to 2 kB | `router.replace("/setup")` in `app/page.tsx` or `app/results/page.tsx`; `router.push("/setup")` in `components/results/NoFit.tsx`; prefetch of `<Link href="/setup">` in `components/results/SummaryBar.tsx` |
| `results?_rsc=…` | 200 or 304 | 57 B to 2 kB | `router.replace("/results")` in `app/page.tsx`; `router.push("/results")` in `app/setup/page.tsx` |
| `?_rsc=…` (the home page `/`) | 200 or 304 | 57 B to 2 kB | prefetch of `<Link href="/">` in `components/AppHeader.tsx` |

What they tell you:

- **They come from Next.js's router, not from your code.** Your code never calls `fetch()`. The
  router asks for each page's RSC payload when it navigates or prefetches.
- **They're tiny** because every page is a client component (`"use client"`), so the payload is
  mostly references to JavaScript the browser already has.
- **200** means "here it is". **304** ("Not Modified") means "the copy you cached is still good".
- **None of them carry the student's answers.** Saving and loading go only to localStorage, which
  never appears in the Network tab.

**Not part of the app:** a request from the **Loom** browser extension also appeared. Extensions
run inside your browser and make their own requests, so DevTools shows them alongside the app's.
To tell them apart, look for the `bruno-systems.vercel.app` domain, or retest in an incognito
window with extensions off.

---

## 3. Where data is stored today

| Data | Where it lives | Who can see it |
|---|---|---|
| Student's answers, favorites, wizard progress (`AppData`) | `localStorage`, key `my-schedule:v1`, as JSON text | Only this browser on this computer |
| The same data while the tab is open | `current` in `state/store.ts` (memory) | Only this tab |
| Course catalog, sections, program requirements | Written into `data/sections.ts` and `data/program.ts` | Everyone (it's part of the code) |
| Schedules | Not stored. Rebuilt by `buildRankedSchedules()` | n/a |
| Server or database | **None for student data.** No API routes, no Supabase yet. Vercel only serves the pages, including the `?_rsc=` payloads | n/a |

You can see the saved data yourself. In Chrome, open DevTools (`F12`), go to
**Application → Local Storage →** your site, and look for the key `my-schedule:v1`.

### What is lost if the student clears their browser data

Clearing "cookies and site data" deletes localStorage. The next visit, `loadData()` finds nothing
and returns `DEFAULT_DATA`, so the student starts over at step 1. They lose:

- Their **year and graduation term** (`profile.year`, `profile.graduationTerm`)
- Their **major, concentrations, and minors** (`profile.major`, `profile.concentrations`,
  `profile.minors`)
- Every **requirement checked off as taken** (`taken`)
- Their **next-term course picks and credit target** (`plan.pickedCourseCodes`,
  `plan.creditTarget`, which resets to 15)
- **Courses added by hand** (`manualCourses`)
- All **time limits**, both "Never" and "Prefer" (`limits`)
- Every **starred favorite schedule** (`favorites`)
- Their **place in the wizard** and the fact that setup was finished (`wizardStep`, `setupDone`)

**Not lost**: the course catalog and requirements (they're in the code), and the app itself.

### Other ways the same data disappears or doesn't follow the student

Because localStorage belongs to one browser, the data also is **not there** when the student:

- opens the app on a **different computer or phone**
- uses a **different browser** on the same computer (Chrome vs. Edge)
- uses a **private or incognito window**, where data is deleted when the window closes, and
  `saveData()` may fail without any message
- clicks **"Start over"** (`resetData()`), which is on purpose

And if the code's `VERSION` in `state/appData.ts` changes from `1`, `loadData()` will ignore old
saved data and start fresh for every student.

### What Supabase would change

Moving `AppData` to a database would mean `updateData()` (or a new server function) also sends
changes to Supabase, and first load would fetch the student's row after they sign in. The data
would then survive clearing the browser and follow the student between devices. The cost is
needing sign-in and new server code to keep each student's data private.
