# Class Schedule Builder v1, spec

> **Status (2026-12-17):** v1 is built. Two later changes replace parts of this spec:
> - **Lab 6:** accounts and saving in Supabase.
> - **Real Gonzaga data** ([real-data-spec.md](real-data-spec.md), PR #15): the sample program and the made-up sections.
>
> Changed parts are marked *Changed* below. The original sample data is kept at the end as a record; the tests still use it.

## Intent
For college students building next term's schedule, who today spend 3 to 5 hours working out which classes they still need and trying combinations of section times by hand (I1, I2). v1 walks the student through a short setup (year, graduation term, program, courses taken, next term's courses and credit target, time limits and preferences), then builds every schedule that fits, ranks them by preference, and shows them on a calendar where the student can swap sections and favorite the ones they like. See [requirements](../discovery/requirements.md).

## Stories and acceptance criteria
See [specs/user-stories.md](user-stories.md):
- S1 (FR-8): Set up my program and mark what I've taken
- S2 (FR-3): Set my time limits and preferences
- S3 (FR-1, FR-4, FR-5, FR-11, FR-12): Get my best schedules
- S4 (FR-2, FR-8, FR-13, NFR-3): Plan with Gonzaga's real courses and sections (added with [real-data-spec.md](real-data-spec.md))
- S5 (FR-13, NFR-4): Sign in and keep my plan on any device ([accounts-spec.md](accounts-spec.md))
- S6 (Lab 6): See the holidays during the term I'm planning ([holidays-spec.md](holidays-spec.md))

## Screens and flow
- Flow: [design/flow.md](../design/flow.md)
- Mockups: setup from [mockup-1.html](../design/mockups/mockup-1.html), results from [mockup-3.html](../design/mockups/mockup-3.html). Reasons in [design/decision.md](../design/decision.md).

### Setup wizard (from Mockup 1)
Five steps in this order, with Back and Next on each:
1. Year and expected graduation term
2. Program: major, concentrations, minors
3. Checklist: check off courses already taken
4. Credit target and courses for next term (plus the Florence checkbox and "Add another course"; see [real-data-spec.md](real-data-spec.md))
5. Hard limits and soft preferences
Finishing step 5 builds the schedules and opens the results screen.

### Results screen (from Mockup 3, with additions)
- **Left sidebar (narrow):** four buttons, each showing its current value: Course picker, Credit total (e.g. "12 of 15 credits"), Requirements left (e.g. "14 left over 3 terms"), and Preferences (hard limits and soft preferences). Each button opens a small pop-up for quick edits with Save and Cancel. Save closes the pop-up, rebuilds the schedules, and updates the calendar. Cancel discards the edits. Mockup 3 does not have this sidebar; it is new.
- **Center:** a weekly calendar showing one schedule at a time. Left and right arrows step through the ranked schedules, with "Schedule <n> of <total>" and the preferences this schedule misses.
- **Star:** in the top corner of the calendar. Clicking it adds the current schedule to Favorites; clicking again removes it.
- **Favorites:** a button in the top left of the screen opens a list of favorited schedules. Clicking one shows it on the calendar.
- **Right panel:** each course in the shown schedule with its sections. The student can swap to a different section, as in Mockup 3.
  - If the new section overlaps another class: alert "This overlaps with another section" with **Acknowledge** (keep the swap) and **Undo** (restore the previous section).
  - If the new section breaks a hard limit or soft preference: alert "This contradicts a preference/limit" with **Acknowledge** and **Undo**.
- **Only section offered:** if a picked course has only one section and it breaks a hard limit, the schedule still includes it, marked "* Only section offered".

## Data
*Changed:*
- **Saving:** since Lab 6 the student signs in and their data is saved in Supabase (see [architecture/erd.md](../architecture/erd.md)). Since 2026-12-17, courses, picks and favorites are saved by course code and CRN.
- **Course data:** programs, requirements, courses and Spring 2027 sections come from Gonzaga's real data in `app/data/gonzaga_business_data/`, not from a static file of sample data.

The data types below are v1's. The current ones are in [real-data-spec.md](real-data-spec.md#data) and `app/src/lib/types.ts`.

v1 stored everything in the browser (localStorage), so it was still there when the student returned on the same device. The program requirements and sample sections were a static data file in the app.

- **StudentProfile:** year, graduationTerm, major, concentrations[], minors[]
- **Requirement:** id, label, group (university core | business core | finance | business analytics), type (course | chooseOne | category), courseCodes[], credits
- **TakenRequirements:** list of requirement ids the student checked
- **Course:** code, title, credits
- **Section:** courseCode, sectionId, days (e.g. MWF, TR), startTime, endTime (always with AM or PM)
- **TimeLimit:** kind (hard | soft), days, startTime, endTime, label
- **NextTermPlan:** creditTarget, pickedCourseCodes[]
- **Schedule:** sections[], preferencesMet, missedPreferences[], onlySectionExceptions[]
- **FavoriteSchedules:** list of saved schedules, including any section swaps

Terms: the current term is Fall 2026, so next term is Spring 2027. Terms left counts fall and spring terms from next term through the graduation term (May 2028 = Spring 2027, Fall 2027, Spring 2028 = 3 terms).

### Sample program (v1 only; now replaced)
*Changed:* replaced by every School of Business program in `programs.csv` and `requirements.csv`. The university core is no longer listed as requirements.

Business Administration, Finance and Business Analytics concentrations:
- **University core:** ENGL 101, PHIL 101 Reasoning, COMM 100, First Year Seminar 193, PHIL 201 Human Nature, PHIL 301 Ethics (3 credits each), plus categories Core Scientific Inquiry, Core Math, Core Christianity & Catholic, Core World Religion, Core Integration Seminar, Core Social & Behavioral Science, Core Literature, Core History, Core Fine Art.
- **Business core:** BUSN 111, ACCT 260, ACCT 261, ECON 201, ECON 202, BMIS 235, BUSN 283, BFIN 320, MGMT 350, MKTG 310, OPER 340, BUSN 480, BUSN 481; choose one of MATH 114, MATH 148, MATH 157; choose one of BUSN 230, MATH 321.
- **Finance:** BFIN 322, BFIN 367, BFIN 422, BFIN 423; choose one elective of BFIN 324, 325, 327, 424, 426, 429A, 429B, 429C.
- **Business Analytics:** BMIS 301, BMIS 302, BMIS 342, ECON 355, BMIS 445.

### Sample sections for Spring 2027 (v1 only; now test data)
*Changed:* the app uses Gonzaga's real Spring 2027 sections. These made-up sections are kept, in the real CSV format, as the test catalog in `app/src/test/sampleCatalog.ts`.

Made up for testing, not Gonzaga's real schedule. Early, late, overlapping, and single-section courses are included on purpose so every acceptance criterion can be tested. All courses are 3 credits.

| Course | Title | Sections |
|---|---|---|
| BFIN 322 | Intermediate Finance | 01 MWF 8:00-8:50 AM; 02 MWF 10:00-10:50 AM; 03 TR 1:15-2:30 PM |
| BFIN 367 | Financial Reporting and Analysis | 01 TR 9:25-10:40 AM; 02 MWF 1:10-2:00 PM |
| BFIN 422 | Investment Analysis | 01 MWF 10:00-10:50 AM; 02 TR 4:30-5:45 PM |
| BFIN 423 | Financial Management Cases | 01 TR 1:15-2:30 PM; 02 MW 5:45-7:00 PM |
| BFIN 324 | Financial Modeling | 01 TR 7:30-8:45 AM (only section; tests "Only section offered") |
| BFIN 426 | Mergers and Acquisitions | none (tests "isn't offered next term") |
| BMIS 301 | Sys Analysis & Design w/Prog | 01 MWF 9:00-9:50 AM; 02 TR 2:40-3:55 PM |
| BMIS 302 | Database Management & Analysis | 01 MWF 11:00-11:50 AM; 02 TR 9:25-10:40 AM |
| BMIS 342 | Data Analytics for Business | 01 MWF 12:00-12:50 PM; 02 TR 4:30-5:45 PM |
| ECON 355 | Regression Analysis | 01 MWF 8:00-8:50 AM; 02 TR 10:50 AM-12:05 PM |
| BMIS 445 | Analytics Practicum 1 | 01 W 6:00-8:30 PM (only section; tests missed preferences) |
| OPER 340 | Operations Management | 01 MWF 2:10-3:00 PM |
| BUSN 481 | Strategic Management | 01 TR 9:25-10:40 AM; 02 MWF 3:10-4:00 PM |

## Decisions already made
- Stack: Next.js (TypeScript) with Tailwind, deployed to Vercel.
- Layout: setup wizard from Mockup 1, results calendar from Mockup 3, plus a new left sidebar with pop-up editors.
- One sample program only, so the app can be tested end to end before gathering data for other programs. *Changed 2026-12-17: real School of Business programs.*
- Data lives in the browser for v1, with no accounts, so v1 is free, private, and needs no backend (NFR-4, NFR-5). Accounts are planned for Lab 6 with the database. *Changed in Lab 6: Supabase sign-in and storage, with Row Level Security.*
- Hard limits are never broken, except when a picked course's only section breaks one. That section is included and marked "* Only section offered", and it counts as a missed limit when ranking.
- Soft preferences only affect ranking, so the student still gets close-to-perfect options instead of "no schedule fits".
- Section swaps are always allowed. Overlaps and broken limits or preferences show an alert with Acknowledge and Undo, because the student may know something the app doesn't.
- Schedules are generated in the browser by trying every combination of sections, which is fast enough for one term of about 5 courses (NFR-2). *Changed 2026-12-17: with real section counts the builder stops at 2,000 schedules and tries sections at the same times once.*
- The app warns about the credit target but never blocks.

## Considered and rejected
- Mockup 1 as the results screen: it doesn't present the classes in a visually easy way. Its step-by-step setup is kept.
- Mockup 2: the screen is busy with a lot of distractions.
- Accounts and login in v1: need a database and sign-in, planned for Lab 6.
- Choosing courses automatically to hit the credit target: bigger feature; students pick courses themselves.
- Logging in with the university account or pulling a transcript: privacy and access risk (NFR-4).
- Professor ratings (FR-6): students already use Rate My Professor (I2), and it adds a data-source risk.

## Out of scope for v1
- ~~Accounts, login, and saving across devices (planned for Lab 6).~~ *Done in Lab 6.*
- ~~Programs other than the sample program.~~ *Done 2026-12-17 for the School of Business; other schools are still out of scope.*
- Term-by-term planning across future semesters.
- Scheduling university core category courses such as Core History; v1 schedules specific courses only.
- Choosing courses automatically.
- Ranking by professor (FR-6), sharing with an advisor (FR-9), auto-registration (FR-10).
- ~~Real section data from the registrar.~~ *Done 2026-12-17: Spring 2027 sections from Gonzaga's public class search.*

## Open questions
- Can one class count for both Core Math and the business math requirement?
- ~~Where can real section times come from, and how often do they change?~~ *Answered in part: Gonzaga's public class search. How often to refresh is still open (see [real-data-spec.md](real-data-spec.md#open-questions)).*
- How do students decide how many credits to take in a term?
- Do students know how many classes they still need to graduate on time?
- Is 6 courses a term the right threshold for the graduation warning?
- Should a schedule with an "Only section offered" exception always rank below schedules without one?
