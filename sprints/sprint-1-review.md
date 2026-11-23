# Sprint 1 Review

## Report

**Plan goal:** By the end of the sprint, I will have interviewed students about their experience scheduling classes, and used what I learn to tailor an app that helps students schedule classes.

**What was produced:**

- Three student interviews, with names removed: [discovery/interview-1.md](../discovery/interview-1.md), [discovery/interview-2.md](../discovery/interview-2.md), [discovery/interview-3.md](../discovery/interview-3.md)
- Requirements covering the problem statement, job to be done, persona, current process, journey map, functional and non-functional requirements, riskiest assumption, and MVP scope: [discovery/requirements.md](../discovery/requirements.md)
- User stories S1–S3 with acceptance criteria: [specs/user-stories.md](../specs/user-stories.md)
- Process flow for S3: [design/flow.md](../design/flow.md)
- Three mockups and the design decision: [design/mockups/](../design/mockups/), [design/decision.md](../design/decision.md)
- v1 spec and a 42-task build plan, with every task checked off: [specs/v1-spec.md](../specs/v1-spec.md), [specs/v1-tasks.md](../specs/v1-tasks.md)
- The v1 app, a Next.js, TypeScript and Tailwind project in [app/](../app/), live at https://bruno-systems.vercel.app. It includes:
  - a five-step setup wizard (year and graduation term, program, requirements checklist, next term's courses and credit target, hard limits and soft preferences)
  - schedule building and ranking by soft preferences, shown on a weekly calendar with arrows
  - a "No schedule fits" explanation
  - the "* Only section offered" exception
  - section swaps with overlap and contradiction alerts
  - a left sidebar with four quick-edit pop-ups
  - favorites
  - 266 Vitest tests
- Usability test 1 and the two changes made from it: [design/usability-test-1.md](../design/usability-test-1.md)
- Lab work: [labs/lab-01/](../labs/lab-01/), [labs/lab-02/](../labs/lab-02/), [labs/lab-03/](../labs/lab-03/), [labs/lab-04/reflection.md](../labs/lab-04/reflection.md)

**When the work happened:**

- 88 commits on 6 days: Nov 11 (3), Nov 12 (3), Nov 13 (6), Nov 19 (16), Nov 22 (35), Nov 23 (25).
- The busiest days were Nov 22 and Nov 23, with 60 of the 88 commits. The user stories, flow, mockups, spec, task plan and app Tasks 1–26 were committed on Nov 22. Tasks 27–42, usability test 1 and its changes, the Lab 4 reflection, and interview 3 were committed on Nov 23.

**Where it got stuck:**

- **Gaps:** no commits Nov 14–18 or Nov 20–21.
- **Commits that fixed or redid earlier work:**
  - "Fix pronoun in interview response" (a5b4b1a) and "Lab 03: rename worksheet to worksheet.csv to match checklist" (ff1a539).
  - "Lab 4 Part C: rework mockup 1 as a step-by-step wizard" (5728062), committed 7 minutes after the first three mockups.
  - "Task 20: … fix whole-day limit labels" (1a0ed4a).
  - The README live URL added in 5502c24 was replaced in 8194415 with the public address.
  - The usability changes (480981c, 9c80afd) replaced the credit and "not offered" messages built in Task 15 and Task 35.
  - Task 42 (4d96550) removed the `/state` testing page added in Task 7.
- **A bug the commit history doesn't show:** during Task 8, the Next → button was invisible in the browser even though tests, lint and build passed. This is recorded in [labs/lab-04/reflection.md](../labs/lab-04/reflection.md).

**SDLC phases covered:**

- **Analysis:** three interviews, `discovery/requirements.md`, and `specs/user-stories.md`. Interview 3 and its requirements updates were added at the end of the sprint (2b69828).
- **Design:** `design/flow.md`, three mockups, `design/decision.md`, and `specs/v1-spec.md`.
- **Implementation:** 42 task commits building `app/` (81 files touched).
- **Testing:**
  - Vitest tests run before each task commit, 266 at the end.
  - A browser walkthrough of the acceptance criteria at the checkpoint (Task 27) and the final pass (Task 42).
  - Usability test 1 with a student who hadn't seen the app.
- **Deployment:** Vercel, with root directory `app`, at https://bruno-systems.vercel.app. The address is linked in `README.md`.
- **Architecture:** `architecture/` has only its `.gitkeep`. The README links to `architecture/diagram.md`, `architecture/erd.md` and `specs/ai-eval-results.md`, which don't exist yet.

**Against the plan:**

- **"Done looks like" said:** "A user can enter their major, their preferred class times, and how much they value a good professor, and the app returns a full schedule plan: the specific classes to take, at what times, and with which professors."
- **What exists:**
  - A user enters their major (plus year, graduation term, concentrations and minors), marks the requirements they've taken, and picks next term's courses and a credit target.
  - They enter preferred class times as hard limits and soft preferences.
  - The app returns ranked schedules with the specific sections and times.
  - The student picks the courses; the app doesn't choose them (listed as out of scope in the MVP).
  - There is no professor data, so the app has no input for how much the student values a good professor and doesn't return professors. Professor ratings (FR-6) were moved out of the MVP in `discovery/requirements.md`.
  - v1 supports one sample program (Business Administration with Finance and Business Analytics) using made-up Spring 2027 sections.
- **Predicted difficulty** was 4. The plan's **Changes** line still reads "none yet".
- **README:** the Context section still has the template placeholders for "My user", "Their problem", "The system" and "Working alone or in a pair".

## Retro

**1. Did you hit the goal? Yes, partly, or no, and why.**

Yes I think I did hit the goal as a student is able to input their situation and recive multiple schedules back in a efficient manner that the student can easily edit and creste a schedule tailored to their wants and needs.

**2. About how many hours did you spend on this sprint, all in?**

around 6-7 hours on this sprint all in

**3. If the plan changed, why?**

The plan as a whole didnt change but there was some smaller deatails that changed after the usability testing so that way the app became easier to use and understand

**4. Actual difficulty, 1 to 5, and why it differed from what you predicted.**

actual difficulty was like a 2.5. I think this is because I did not fully develop the app yet and it only works for as more of a demo right now

**5. What will you change next sprint (or on your next project)?**

For my next sprint I will try to implement actual Gonzaga data and make this more usable for students across all majors and degrees
