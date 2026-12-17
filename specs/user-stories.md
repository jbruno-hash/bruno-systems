# User stories

Source requirements: discovery/requirements.md

Criteria are referred to by position (S1-1 is the first bullet under S1), so out-of-date ones are updated or crossed out in place instead of deleted. Updated 2026-12-17 for the real Gonzaga data ([real-data-spec.md](real-data-spec.md)).

### S1 (FR-8): Set up my program and mark what I've taken
As a **student planning next term**, I want **to enter my year, graduation date, and program, then check off what I've already taken** so that **the app knows exactly what I still need without me updating an old spreadsheet**.

Acceptance criteria:
- WHEN the student enters their year, expected graduation term, major, and any concentrations or minors THE SYSTEM SHALL show every School of Business requirement for that program (the BBA business core, the major, each concentration and each minor) as a checklist, grouped by program and then by requirement group. *(Updated 2026-12-17 for real Gonzaga data; see [real-data-spec.md](real-data-spec.md).)*
- WHEN the student checks a course as taken THE SYSTEM SHALL remove it from "Still needed" and update the count, for example "14 courses left over 3 terms." *(Updated 2026-12-17 for real Gonzaga data; see [real-data-spec.md](real-data-spec.md).)*
- WHEN a requirement is "choose one of" a list of courses THE SYSTEM SHALL show those courses together as one group, labeled "Choose 1 of", and count the requirement as done when any one of them is checked. *(Updated 2026-12-17 for real Gonzaga data; see [real-data-spec.md](real-data-spec.md).)*
- WHEN a requirement can't be matched to course codes (a TEXT group, such as the Broadening course) THE SYSTEM SHALL show its text with the status "Check with your advisor" and not check it automatically. *(Updated 2026-12-17 for real Gonzaga data; see [real-data-spec.md](real-data-spec.md).)* *Replaces: core categories such as Core History shown as one checkbox; the university core is no longer listed.*
- WHEN the student clicks Continue without choosing a year, graduation term, or major THE SYSTEM SHALL stay on the page and show "Choose your <missing field> to continue."
- IF the graduation term is in the past or is the current term THE SYSTEM SHALL show "Pick a graduation term after <current term>."
- IF the requirements left need more than 6 courses per term THE SYSTEM SHALL show "That's more than 6 courses a term. Check your graduation date with your advisor."
- ~~IF the student selects a program the app doesn't support yet THE SYSTEM SHALL show "<program> isn't available yet" and let them add courses by hand.~~ *Removed 2026-12-17: every School of Business major, concentration and minor is supported. Other courses are added with the course search (S4).*

### S2 (FR-3): Set my time limits and preferences
As a **student with commitments outside class**, I want **to set times I can never be in class and times I'd rather avoid** so that **I only get schedules I can live with**.

Acceptance criteria:
- WHEN the student sets a hard limit, for example "No classes before 9:00 AM", THE SYSTEM SHALL save it and show it under "Never".
- WHEN the student sets a soft preference, for example "Prefer to finish by 5:30 PM", THE SYSTEM SHALL save it and show it under "Prefer".
- WHEN a time range's end time is at or before its start time THE SYSTEM SHALL not save it and show "End time must be after start time."

### S3 (FR-1, FR-4, FR-5, FR-11, FR-12): Get my best schedules
As a **student**, I want **to pick next term's courses and get schedules built for me and ranked by my preferences** so that **I don't spend 3 to 5 hours trying combinations by hand**.

Acceptance criteria:
- WHEN the student picks courses for next term from "Still needed" THE SYSTEM SHALL list them under "Next term".
- WHEN the student enters a credit target for next term, for example 15, THE SYSTEM SHALL show a running total as courses are picked, for example "12 of 15 credits".
- IF the picked courses' credits are above or below the target THE SYSTEM SHALL show "You've picked <total> credits; your target is <target>" and still let the student build schedules.
- WHEN the student clicks "Build my schedule" with no courses picked THE SYSTEM SHALL show "Pick at least one course for next term."
- IF a picked course has no sections next term THE SYSTEM SHALL show "<course> isn't offered next term" and let the student remove it.
- WHEN the student clicks "Build my schedule" THE SYSTEM SHALL show only schedules that include one section of every course picked for next term, have no overlapping sections, and break no hard limit, except that a course whose only section breaks a hard limit is included and marked "* Only section offered".
- WHEN more than one schedule fits THE SYSTEM SHALL list them best first by how many soft preferences each meets, and show which preferences each one misses.
- IF no schedule fits THE SYSTEM SHALL show "No schedule fits your hard limits" and name the course and limit that conflict.
- WHEN the student clicks the left or right arrow THE SYSTEM SHALL show the previous or next schedule on the calendar and "Schedule <n> of <total>".
- WHEN the student swaps to a section that overlaps another class THE SYSTEM SHALL show "This overlaps with another section" with Acknowledge, which keeps the swap, and Undo, which restores the previous section.
- WHEN the student swaps to a section that breaks a hard limit or soft preference THE SYSTEM SHALL show "This contradicts a preference/limit" with Acknowledge and Undo.
- WHEN the student clicks the star on a schedule THE SYSTEM SHALL add it to Favorites, and the Favorites list SHALL show every starred schedule.
- WHEN the student saves a change in a sidebar pop-up THE SYSTEM SHALL rebuild the schedules and update the calendar.
- WHEN the student clicks Save in the Course picker or Credit total pop-up, or Next on setup step 4, and the picked credits don't match the target THE SYSTEM SHALL show "You've picked <total> credits; your target is <target>" right away in an alert dialog on top, with "Keep these courses", which saves and continues, and "Undo", which puts the courses back to how they were before this edit.
- WHEN the student clicks Save in the Course picker or Credit total pop-up, or Next on setup step 4, and a picked course has no sections next term THE SYSTEM SHALL show "<course> isn't offered next term" right away in an alert dialog on top, with "Remove it", which removes the course and continues, and "Undo", which puts the courses back to how they were before this edit.
- WHEN the "Still needed" list in setup step 4 or the Course picker pop-up includes a course with no sections next term THE SYSTEM SHALL show a small red dot and "Not offered Spring 2027" next to it, and keep it visible and pickable. *(Updated 2026-12-17 for real Gonzaga data; see [real-data-spec.md](real-data-spec.md).)* *Replaces: a key above the list reading "Course not offered next semester".*

### S4 (FR-2, FR-8, FR-13, NFR-3): Plan with Gonzaga's real courses and sections
As a **Gonzaga School of Business student**, I want **the app to use my real program, the real catalog, and the real Spring 2027 class times** so that **the plan I make is one I can actually register for**.

Added 2026-12-17. Spec: [real-data-spec.md](real-data-spec.md).

Acceptance criteria:
- WHEN the student opens the Program step THE SYSTEM SHALL offer the majors, concentrations, and minors from `programs.csv` (Business Administration or Accounting), hide minors for non-business students only, and show "Requirements are from Gonzaga's 2026–27 catalog. Confirm your plan with your advisor." under the choices.
- WHEN a Business Administration student clicks Next with no concentration THE SYSTEM SHALL stay on the page and show "Choose at least one concentration to continue."
- IF the only concentration chosen is International Business THE SYSTEM SHALL show "International Business can only be added as a second concentration. Choose another concentration too." (rule R8)
- WHEN the student checks off a course that `course_equivalents.csv` maps to a required course, for example BMIS 331 for BMIS 301, THE SYSTEM SHALL count it for that requirement.
- WHEN a course could count for two requirement groups THE SYSTEM SHALL list it once in "Still needed" and count it only where the rules in `rules.csv` allow, for example at most one course shared between two concentrations (R7).
- WHEN a Business Administration student has picked at least one concentration THE SYSTEM SHALL mark the major's "Concentration" group Complete and list the concentrations by name.
- WHEN a course in "Still needed" has no Spring 2027 section THE SYSTEM SHALL label it "Not offered Spring 2027" and never invent a time for it.
- IF a course's prerequisites look unmet THE SYSTEM SHALL show "Needs <course>" and not let the student pick it, counting a prerequisite marked "may be taken concurrently" when it is picked for the same term.
- IF a course's prerequisite reads "See Zagweb" THE SYSTEM SHALL let the student pick it and show "Check prerequisites in Zagweb".
- WHEN the student types a course code or title in "Add another course" THE SYSTEM SHALL list matching catalog courses from any department, add the chosen one to the plan under "Added by you", and show "<code> isn't in the Gonzaga course catalog." for an unknown code.
- WHEN the schedules are built THE SYSTEM SHALL use main campus undergraduate sections only, or only Florence sections when the student checks "I'm studying in Florence in Spring 2027".
- WHEN a section has the same CRN on two rows THE SYSTEM SHALL treat it as one section that meets at both times, and reject it if either meeting overlaps another class or breaks a hard limit.
- WHEN a section has no set meeting time THE SYSTEM SHALL list it under the calendar as "No set meeting time" and never count it as an overlap.
- WHEN the student saves their checklist, next-term picks, or a favorite THE SYSTEM SHALL save them by course code and CRN, so they load again on any device after signing in.
- IF a requirement or section in the data files names a course code that isn't in `courses.csv` THE SYSTEM SHALL stop loading the course data and list every problem instead of showing a partial checklist.

### S5 (FR-13, NFR-4): Sign in and keep my plan on any device
As a **student who plans on more than one device**, I want **to sign in and have my answers saved to my account** so that **my plan is there on any computer or phone and nobody else can see it**.

Added 2026-12-17 to record what was built in Lab 6. Spec: [accounts-spec.md](accounts-spec.md).

Acceptance criteria:
- WHEN a student who isn't signed in opens any page THE SYSTEM SHALL show the sign-in form instead of the page.
- WHEN the student creates an account with an email and a password of at least 6 characters THE SYSTEM SHALL create it and, if the email must be confirmed first, show "Check your email for a link to confirm your account, then sign in here."
- WHEN the student signs in with a wrong email or password THE SYSTEM SHALL stay on the sign-in form and show the reason from Supabase.
- WHEN the student signs in THE SYSTEM SHALL load their saved profile, programs, checklist, next-term plan, limits, and favorites, and open the page where they left off.
- WHEN the student changes anything THE SYSTEM SHALL save it to their account right away, showing "Saving…" in the header until it's done.
- IF a save fails THE SYSTEM SHALL show the error with "Your last change may not be saved; reload to see what is." and a Dismiss button.
- IF loading their data fails THE SYSTEM SHALL show "Couldn't load your schedule." with the reason and a Try again button.
- WHEN the student clicks "Sign out" THE SYSTEM SHALL finish saving, sign them out, and show the sign-in form; their data stays saved.
- WHEN the student clicks "Start over" and confirms "Start over? This clears everything you've entered." THE SYSTEM SHALL delete their saved data and return to step 1.
- WHEN one student is signed in THE SYSTEM SHALL never show or change another student's data, even if the database is queried directly with the app's public key (Row Level Security on every table).
- IF the Supabase settings are missing, or the key is a secret key, THE SYSTEM SHALL show what to fix in `app/.env.local` without showing the key.

### S6 (Lab 6): See the holidays during the term I'm planning
As a **student looking at my Spring 2027 schedules**, I want **to see the public holidays that fall during the term** so that **I know which class days are likely off**.

Added 2026-12-17 to record what was built in Lab 6. Spec: [holidays-spec.md](holidays-spec.md).

Acceptance criteria:
- WHEN the results screen opens THE SYSTEM SHALL show "Holidays during Spring 2027" with the approximate term dates and each US public holiday in the term, in date order, e.g. "Mon, Jan 18 Martin Luther King, Jr. Day".
- IF no holiday falls in the term THE SYSTEM SHALL show "No public holidays fall during this term."
- WHILE the holidays are loading THE SYSTEM SHALL show "Checking for holidays…"
- IF the holiday service is down THE SYSTEM SHALL show "The holiday service is down right now, so holidays can't be shown. Your schedules aren't affected." with a Try again button.
- IF the holiday service doesn't answer within 5 seconds THE SYSTEM SHALL stop waiting and show "The holiday service took more than 5 seconds to answer, so holidays can't be shown right now. Try again in a minute."
- IF the holiday service sends back something that isn't a list of holidays THE SYSTEM SHALL show "The holiday service sent back something unexpected, so holidays can't be shown right now."
- WHEN holidays are fetched THE SYSTEM SHALL call the holiday service only from the app's server (`/api/holidays`), never from the browser.

