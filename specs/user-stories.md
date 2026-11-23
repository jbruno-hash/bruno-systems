# User stories

Source requirements: discovery/requirements.md

### S1 (FR-8): Set up my program and mark what I've taken
As a **student planning next term**, I want **to enter my year, graduation date, and program, then check off what I've already taken** so that **the app knows exactly what I still need without me updating an old spreadsheet**.

Acceptance criteria:
- WHEN the student enters their year, expected graduation term, major, and any concentrations or minors THE SYSTEM SHALL show every requirement for that program, including the university core, as a checklist.
- WHEN the student checks a requirement as taken THE SYSTEM SHALL remove it from "Still needed" and update the count, for example "14 requirements left over 3 terms."
- WHEN a requirement is "choose one of" a list of courses THE SYSTEM SHALL show those courses together as one group and count the requirement as done when any one of them is checked.
- WHEN a requirement is a core category, such as Core History, THE SYSTEM SHALL show it as one checkbox and count it as done when checked.
- WHEN the student clicks Continue without choosing a year, graduation term, or major THE SYSTEM SHALL stay on the page and show "Choose your <missing field> to continue."
- IF the graduation term is in the past or is the current term THE SYSTEM SHALL show "Pick a graduation term after <current term>."
- IF the requirements left need more than 6 courses per term THE SYSTEM SHALL show "That's more than 6 courses a term. Check your graduation date with your advisor."
- IF the student selects a program the app doesn't support yet THE SYSTEM SHALL show "<program> isn't available yet" and let them add courses by hand.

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
- WHEN the "Still needed" list in setup step 4 or the Course picker pop-up includes a course with no sections next term THE SYSTEM SHALL show a small red dot next to it, keep it visible and pickable, and show a key above the list: a red dot followed by "Course not offered next semester".
