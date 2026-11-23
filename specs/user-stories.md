# User stories

Source requirements: discovery/requirements.md

### S1 (FR-8): Set up my program and mark what I've taken
As a **student planning next term**, I want **to enter my year, graduation date, and program, then check off courses I've already taken** so that **the app knows exactly what I still need without me updating an old spreadsheet**.

Acceptance criteria:
- WHEN the student enters their year, expected graduation term, major, and any concentrations or minors THE SYSTEM SHALL show every required course for that program as a checklist.
- WHEN the student checks a course as taken THE SYSTEM SHALL remove it from "Still needed" and update the count, for example "14 courses left over 3 terms."
- WHEN the student clicks Continue without choosing a year, graduation term, or major THE SYSTEM SHALL stay on the page and show "Choose your <missing field> to continue."
- IF the graduation term is in the past or is the current term THE SYSTEM SHALL show "Pick a graduation term after <current term>."
- IF the courses left need more than 6 per term THE SYSTEM SHALL show "That's more than 6 courses a term. Check your graduation date with your advisor."
- IF the student selects a program the app doesn't support yet THE SYSTEM SHALL show "<program> isn't available yet" and let them add courses by hand.

### S2 (FR-3): Set my time limits and preferences
As a **student with commitments outside class**, I want **to set times I can never be in class and times I'd rather avoid** so that **I only get schedules I can live with**.

Acceptance criteria:
- WHEN the student sets a hard limit, for example "No classes before 9:00 AM", THE SYSTEM SHALL save it and show it under "Never".
- WHEN the student sets a soft preference, for example "Prefer to finish by 5:30 PM", THE SYSTEM SHALL save it and show it under "Prefer".
- WHEN a time range's end time is at or before its start time THE SYSTEM SHALL not save it and show "End time must be after start time."

### S3 (FR-4, FR-5): Get my best schedules
As a **student**, I want **schedules built for me and ranked by my preferences** so that **I don't spend 3 to 5 hours trying combinations by hand**.

Acceptance criteria:
- WHEN the student clicks "Build my schedule" THE SYSTEM SHALL show only schedules that include one section of every needed course, have no overlapping sections, and break no hard limit.
- WHEN more than one schedule fits THE SYSTEM SHALL list them best first by how many soft preferences each meets, and show which preferences each one misses.
- IF no schedule fits THE SYSTEM SHALL show "No schedule fits your hard limits" and name the course and limit that conflict.
