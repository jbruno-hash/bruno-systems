# Usability test 1

- Tester: a student who had not seen the app (name removed)
- Where: live site, https://bruno-systems.vercel.app, fresh browser
- Task given: "You're a junior majoring in business administration with concentrations in Finance and business analytics planning next semester. Use this to get a schedule with 5 classes and no classes before 9 AM, and save the one you'd actually pick."
- Finished: yes

## What happened

- Set up everything (year, program, checklist, courses, limits) without any issues.
- Hesitated: tried to adjust classes in the Course picker pop-up and immediately hit Save. Save seemed not to work, because the credit warning with "Keep these courses" appeared at the bottom of the pop-up out of view. Eventually found "Keep these courses".
- Clicked with no visible result: Save in the Course picker pop-up (the response was hidden at the bottom).
- Hesitated: changed which classes to take several times; some weren't offered next semester, and the app only said so after hitting Save. Nothing in the course list showed which courses weren't offered.
- Added preferences easily.
- Said favoriting schedules is very easy and useful.

## Top two changes

1. After Save, show the credit warning as a pop-up right away with "Keep these courses" and "Undo", instead of at the bottom of the panel.
2. Mark courses not offered next semester with a small red dot, with a key at the top: "● Course not offered next semester". Keep them visible so students know they'll need to take them in a future term.

## Changes made

1. **Credit and "not offered" warnings show as an alert on top, right away** (commit `480981c`).
   - Save in the Course picker and Credit total pop-ups, and Next on setup step 4, now open a small alert dialog on top of the page, like the section swap alerts, instead of a message at the bottom of the panel.
   - "You've picked <total> credits; your target is <target>." has **Keep these courses** (saves and continues) and **Undo**.
   - "<course> isn't offered next term." has **Remove it** (removes the course and continues) and **Undo**.
   - Undo puts the courses back to how they were before this edit: when the pop-up opened, or when the student arrived on step 4. Escape closes the alert and leaves the courses as they are.
2. **Courses not offered next semester are marked** (commit `9c80afd`).
   - In the "Still needed" list (setup step 4 and the Course picker pop-up), every course with no sections next term, like BFIN 426, has a small red dot.
   - A key above the list reads "● Course not offered next semester".
   - These courses stay visible and can still be picked.

Acceptance criteria for both were added to S3 in [specs/user-stories.md](../specs/user-stories.md).
