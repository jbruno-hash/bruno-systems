# Sprint 2 Review

## Report

**Plan goal:** No Sprint 2 plan was written or committed (`sprints/` has no `sprint-2-plan.md`, and none appears in the git history). The goal below is quoted from the **Sprint 2 assignment**, not from the student's own plan:

> "Turn the first version into a real system: data that persists with access rules, a safe way to change it, and an AI feature that you have tested."

Sprint window used for this review: November 24 to December 17, 2026 (Sprint 2 is due at the final exam period on Thursday, December 17).

**What was produced:**

- **Supabase sign-in and storage (Lab 6):**
  - Email-and-password accounts, and the student's data saved in Supabase Postgres ([app/src/components/AuthGate.tsx](../app/src/components/AuthGate.tsx), [app/src/state/remote.ts](../app/src/state/remote.ts)).
  - ER diagram, schema, Row Level Security policies on all 15 tables, and seed data ([architecture/erd.md](../architecture/erd.md), [architecture/schema.sql](../architecture/schema.sql), [architecture/policies.sql](../architecture/policies.sql), [architecture/seed.sql](../architecture/seed.sql)).
  - Lab notes, including an RLS test with two users and SQL queries ([labs/lab-06/](../labs/lab-06/)).
- **Holidays during the term:** server route `/api/holidays` calling the Nager.Date API, with down, slow and unexpected-answer handling, tested by hand ([app/src/app/api/holidays/route.ts](../app/src/app/api/holidays/route.ts), [labs/lab-06/api-test.md](../labs/lab-06/api-test.md)).
- **A safe way to change the system (Lab 7):**
  - GitHub Actions runs `npm test` on every push and pull request ([.github/workflows/test.yml](../.github/workflows/test.yml)).
  - Acceptance-criteria tests for S1–S3 (commit `484e28d`).
  - Deploy notes and CI screenshots ([labs/lab-07/](../labs/lab-07/)).
- **AI feature (Lab 8):** an AI helper that pre-fills the Never/Prefer limits from the student's own words, via `/api/parse-limits` calling Claude.
  - Spec and cost estimate: [specs/ai-feature.md](../specs/ai-feature.md).
  - A 12-case evaluation set and the results of four runs: [specs/ai-eval.csv](../specs/ai-eval.csv), [specs/ai-eval-results.md](../specs/ai-eval-results.md).
  - A versioned prompt: [app/prompts/parse-limits.ts](../app/prompts/parse-limits.ts).
- **Real Gonzaga data (PR #15):** Gonzaga's 2026–27 catalog (3,891 courses), every Spring 2027 section (2,206), and the School of Business requirements and rules, replacing the sample data.
  - The CSV files and the code that loads them: [app/data/gonzaga_business_data/](../app/data/gonzaga_business_data/), [app/src/data/](../app/src/data/).
  - Prerequisite checks, "Not offered Spring 2027", a course search, and Florence sections.
  - Migration 001 and its rollback, which save choices by course code and CRN: [architecture/migrations/](../architecture/migrations/).
- **Specs (PRs #16 and #17):**
  - New specs: [specs/real-data-spec.md](../specs/real-data-spec.md), [specs/accounts-spec.md](../specs/accounts-spec.md), [specs/holidays-spec.md](../specs/holidays-spec.md).
  - New user stories S4–S6, with out-of-date S1 and S3 criteria updated: [specs/user-stories.md](../specs/user-stories.md).
  - Status notes added to [specs/v1-spec.md](../specs/v1-spec.md).
- **Architecture docs (PR #17):** a diagram of the system today and a sequence diagram of one visit ([architecture/diagram.md](../architecture/diagram.md)), and the data flow rewritten for saving to Supabase ([architecture/data-flow.md](../architecture/data-flow.md)). They replace the November 29 v1 versions, made in Lab 5, which showed the app before the database ([labs/lab-05/](../labs/lab-05/)).
- **Other app changes:** a "Plan your next term in minutes" tagline (PR #11).
- **Tests:** Sprint 1 ended with 266 Vitest tests in 22 test files. The suite now has 422 tests in 33 files, all passing.
- **Live app:** https://bruno-systems.vercel.app, linked in [README.md](../README.md).
- **Merged pull requests in the window:** #10 to #17 (8).

**When the work happened:**
- 31 commits, plus 4 merge commits, on 7 days: Nov 29 (2), Dec 2 (4), Dec 7 (4), Dec 8 (1), Dec 9 (5), Dec 10 (7) and Dec 16 (8).
- The busiest days were Dec 16 (8 commits: PR #15 fixes, PRs #16 and #17) and Dec 10 (7 commits: Lab 8 reflection, the real data).
- Files changed in the window, by folder: `app/` 150, `labs/` 24, `architecture/` 20, `specs/` 14, `README.md` 2, `discovery/` 1, `.github/` 1. Nothing in `design/` changed.

**Where it got stuck:**
- **Gaps:**
  - No commits from Nov 24 to Nov 28. The first commit of the sprint was Nov 29.
  - No commits from Nov 30 to Dec 1, or from Dec 3 to Dec 6.
  - No commits from Dec 11 to Dec 15, while PR #15 was open (pushed Dec 10, merged Dec 16).
- **The AI evaluation was run four times:** 7/10 with prompt v1, then 9/10 after "Prompt v2: define vague time words" (`6157309`), then 11/12 twice after two cases were added. The four runs are logged in `specs/ai-eval-results.md`.
- **Fixes to earlier work:**
  - `8e68363` changed the catalog loader two minutes after `0712e61`, because the build warned it would trace (include) the whole project.
  - `f7ccb7a`, six days after migration 001 was written, added the `grant` its three new tables needed. Without it, signed-in users would have been denied access.
- **Follow-up changes before merging PR #15 (all Dec 16):**
  - `d3710ef`: the Concentration group showed raw `CON_` text.
  - `fb87b91`: room numbers were cut off in calendar boxes.
  - `a39e829`: the "Verify with your advisor" badges were replaced with one catalog note.
- **Docs out of date:** `specs/`, `architecture/diagram.md` and `architecture/data-flow.md` still described the v1 design (localStorage, sample data) until PRs #16 and #17 on Dec 16, two weeks after Supabase was added on Dec 2.
- No commits were reverted.

**SDLC phases covered:**
- **Analysis:**
  - Lab 5 teardown and trace, and the code base analysis ([architecture/code-base-analysis.md](../architecture/code-base-analysis.md)).
  - The Dec 17 note on FR-8 in [discovery/requirements.md](../discovery/requirements.md).
  - The open questions in the new specs.
- **Design:**
  - The ERD, schema and RLS policies (Dec 2), and migration 001 with its rollback.
  - The specs for the real data, accounts, holidays and the AI feature, and the AI output schema.
  - The architecture and data-flow diagrams.
  - No changes in `design/`.
- **Implementation:** Supabase sign-in and storage, the holidays route, the AI limits helper, the real-data loaders and validation, the requirements engine, prerequisite checks, the scheduler changes for multi-meeting sections, and the course search.
- **Testing:**
  - Acceptance-criteria tests (`484e28d`), and tests for the real data and the loaders (`2c6ffdf`).
  - GitHub Actions on every push and PR.
  - The AI eval, with 12 cases and 4 recorded runs.
  - The manual RLS test and API failure tests in `labs/lab-06/`.
  - Migration 001 dry-run on a local Postgres before it was run on Supabase.
  - The calendar box text measured in a browser.
- **Deployment:**
  - Lab 7 deploy notes and CI screenshots.
  - Vercel deploys `main` to the public URL and builds a preview for each PR.
  - Migration 001 was run on the live Supabase database on Dec 16.

**Against the plan:** There is no plan file; "Done looks like" below is quoted from the Sprint 2 assignment's required output. No predicted difficulty was written down at the start of the sprint.

| Done looks like (from the assignment) | What exists in the repo |
|---|---|
| An architecture diagram of my system in `architecture/` | [architecture/diagram.md](../architecture/diagram.md), updated Dec 16 (PR #17) to show the current system: the browser, Next.js, `/api/catalog` with the CSV files, Supabase Auth and database with RLS, the AI route calling Claude, and the holidays API. The earlier version (Nov 29) showed v1 without a database. |
| An ER diagram and a Supabase database with row level security on every table | [architecture/erd.md](../architecture/erd.md), with the migration 001 tables added. [architecture/policies.sql](../architecture/policies.sql) turns on RLS, with four owner-only policies, for all 15 tables in `schema.sql`. [labs/lab-06/rls-test.md](../labs/lab-06/rls-test.md) records a two-user test. The repo can't show the live database's settings; migration 001 was dry-run with RLS checks before it was run. |
| At least two merged pull requests | 8 merged in the window (#10–#17). |
| At least three automated tests that run on every push | `test.yml` runs `npm test` on every push and pull request: 422 tests in 33 files, passing on PRs #15–#17. |
| One AI feature with a written evaluation of at least ten test cases | The AI limits helper. [specs/ai-eval.csv](../specs/ai-eval.csv) has 12 cases; [specs/ai-eval-results.md](../specs/ai-eval-results.md) records 4 runs (latest 11/12). |
| An updated spec for each feature I added | Supabase sign-in and saving: [specs/accounts-spec.md](../specs/accounts-spec.md). Holidays: [specs/holidays-spec.md](../specs/holidays-spec.md). AI helper: [specs/ai-feature.md](../specs/ai-feature.md). Real data: [specs/real-data-spec.md](../specs/real-data-spec.md). Stories S4–S6 are in [specs/user-stories.md](../specs/user-stories.md). The accounts and holidays specs were written Dec 16, after the features (Dec 2). |
| The deployed system at a public URL linked in README.md | https://bruno-systems.vercel.app, in the README's "Where the work lives" table. The README's "Context" section (user, problem, system) is still the unfilled template. |

## Retro

**1. Did you hit the goal? Yes, partly, or no, and why.**

I think I partly hit my goal as the app works and is fully functional for business studenst but not for any GU student

**2. About how many hours did you spend on this sprint, all in?**

I probably spent around 18 hours on all of the sprints

**3. If the plan changed, why?**

Orginally it was going to be for all GU students but I started with fake data in sprint 1. This set me back and as i was inputting real data I was only able to make it for just business students.

**4. Actual difficulty, 1 to 5, and why it differed from what you predicted.**

My predicted difficulted was a 4 and I think that 3 is the actual difficulty. There were some troubling things that slowed the process down like getting all the correct data. But overall I didn't have any major setbacks.

**5. What will you change next sprint (or on your next project)?**

If I continue with this I would try getting all of the data and make it accessable to any GU student.

**6. If this system were going into production for your user, what would you do next, and why?**

I would try to make it so that way I can sync it to students transcrips so thatw ay they don't need to manually put in data and speed up the process even more.
