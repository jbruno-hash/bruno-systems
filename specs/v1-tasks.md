# v1 task plan

Built from [v1-spec.md](v1-spec.md) and [user-stories.md](user-stories.md). AC labels count the acceptance-criteria bullets in user-stories.md in order (S1-1…S1-8, S2-1…S2-3, S3-1…S3-13). Each task takes 10 to 30 minutes. A task gets checked off once it has been confirmed working.

## Phase A: Project setup and sample data
- [x] Task 1: Scaffold Next.js (TypeScript, Tailwind, App Router) in app/, add Vitest and `npm test`, home page "My Schedule · Planning Spring 2027" (setup)
- [x] Task 2: Data types from the spec's Data section in src/lib/types.ts (all stories)
- [x] Task 3: Time helpers: parse/format AM-PM times, shared days, overlapping ranges, with tests (S3-6 groundwork)
- [x] Task 4: Sample program requirements: university core, business core, Finance, Business Analytics (S1-1)
- [x] Task 5: Spring 2027 sample sections and course titles, with tests (S3-5, S3-6)
- [x] Task 6: Terms helpers: current term Fall 2026, terms left (May 2028 = 3), with tests (S1-2, S1-6)
- [x] Task 7: App state saved in localStorage, with a "Start over" reset (spec Data)

## Phase B: Setup wizard
- [x] Task 8: /setup wizard shell: 5 steps, Back/Next, header with current and planning term (wizard)
- [x] Task 9: Step 1: year and graduation term, missing-field and past-term messages (S1-5, S1-6)
- [x] Task 10: Step 2: major, concentrations, minors; missing major and "isn't available yet" messages (S1-1, S1-5, S1-8)
- [x] Task 11: Requirements logic: program requirements, done rules for course/choose-one/category, count left, 6-a-term check, with tests (S1-2, S1-3, S1-4, S1-7)
- [x] Task 12: Step 3: requirements checklist with live "N requirements left over T terms" and 6-a-term warning (S1-1, S1-2, S1-3, S1-4, S1-7)
- [x] Task 13: Add courses by hand for an unsupported program (S1-8)
- [x] Task 14: Step 4: credit target, Still needed list, Next term list, running "12 of 15 credits" (S3-1, S3-2)
- [x] Task 15: Step 4 checks: no courses picked, credit mismatch warning, "isn't offered next term" with Remove (S3-3, S3-4, S3-5)
- [x] Task 16: Limits logic: end-after-start check, labels, section hits limit, with tests (S2-3)
- [x] Task 17: Step 5: Never and Prefer lists, add form, presets, end-time error (S2-1, S2-2, S2-3)
- [x] Task 18: Finishing step 5 saves and opens /results; answers survive a refresh (wizard, flow)

## Phase C: Building and ranking schedules
- [x] Task 19: Schedule builder: every combination with no overlaps and no hard limit broken, with tests and a speed test (S3-6, NFR-2)
- [ ] Task 20: Ranking by soft preferences met, with missed preferences listed, with tests (S3-7)
- [ ] Task 21: No-fit explanation naming the course and limit, or the overlapping courses, with tests (S3-8)
- [ ] Task 22: /results page: build schedules from saved state, send back to setup if unfinished (S3, flow)
- [ ] Task 23: Weekly calendar: Mon–Fri grid, colored course blocks, hard-limit shading (S3 display)
- [ ] Task 24: Arrows, "Schedule n of total", and the preferences each schedule misses (S3-9, S3-7)
- [ ] Task 25: "No schedule fits your hard limits" state with Change courses / Change time limits (S3-8)

## Checkpoint: first Vercel-ready version
- [ ] Task 26: Build, lint, and tests pass; fix rendering mismatches; app/README.md (NFR, done)
- [ ] Task 27: Walk through S1-1…8, S2-1…3, S3-1…9 in the running app; deploy to Vercel with root directory app (checkpoint)

## Phase D: After the checkpoint
- [ ] Task 28: "* Only section offered" exception in the builder, ranking, and calendar, with tests (S3-6)
- [ ] Task 29: Right panel: each course's sections, swap a section in the shown schedule (S3-10, FR-11)
- [ ] Task 30: Swap check logic: overlaps, contradicts a limit/preference, with tests (S3-10, S3-11)
- [ ] Task 31: Swap alerts with Acknowledge and Undo (S3-10, S3-11)
- [ ] Task 32: Show acknowledged overlaps on the calendar (S3-10)
- [ ] Task 33: Left sidebar with 4 buttons showing live values (spec sidebar)
- [ ] Task 34: Pop-up shell: Save rebuilds and updates the calendar, Cancel discards (S3-13)
- [ ] Task 35: Course picker pop-up (S3-1…S3-5, S3-13)
- [ ] Task 36: Credit total pop-up (S3-2, S3-3, S3-13)
- [ ] Task 37: Requirements-left pop-up (S1-2, S3-13)
- [ ] Task 38: Preferences pop-up (S2-1…S2-3, S3-13)
- [ ] Task 39: Favorites logic: toggle and save in localStorage including swaps, with tests (S3-12)
- [ ] Task 40: Star in the calendar's top corner (S3-12)
- [ ] Task 41: Favorites button and list; clicking one shows it on the calendar (S3-12)
- [ ] Task 42: Final walkthrough of all ACs; build, lint, tests pass; redeploy (all)
