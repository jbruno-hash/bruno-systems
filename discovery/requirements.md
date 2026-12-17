# Requirements: My Schedule

**Sources:** [Interview 1](interview-1.md) (I1), [Interview 2](interview-2.md) (I2), [Interview 3](interview-3.md) (I3)

## Problem statement

Students building their schedule for the next term spend roughly 2 to 4 hours (I3), 3 hours (I1), or as much as 5 hours (I2) piecing it together by hand. They have to sort out which classes are required versus optional (I1, I2, I3), find section times that fit around their other commitments (I1), and pick professors they want (I2). The hardest part is working through all the possible combinations of classes and times (I1), and deciding which classes to take in the first place is frustrating (I2); finding the classes needed for the major was the hardest part for I3. Their workarounds (a paper notebook of candidate times in I1, a freshman-year Excel sheet that has drifted out of date in I2, looking through the Gonzaga course directory in I3) are slow, and the whole process is a source of stress (I2). This happens every registration period (*Assumption*: frequency was not asked directly).

## Job to be done

When I'm registering for next term's classes, I want a conflict-free schedule that covers my required courses at times and with professors that work for me, so I can stop spending hours stressing over building it by hand (I1, I2, I3).

## Users and stakeholders

| Role | Who (initials or title) | What they need from the system |
|---|---|---|
| Primary user | Undergraduate student (I1, I2, I3) | A valid schedule that fits their required courses, preferred times, and preferred professors, produced quickly (I1, I2, I3) |
| Stakeholder (affected) | Academic advisor (I2, I3) | Students arriving with a plan that matches their degree path, so advising time goes to course choices, not logistics (I2). In I3 the advisor didn't really answer which classes to take, so the student looked it up online. |
| Stakeholder (provides data) | Registrar / course catalog | Accurate, current section times and availability (*Assumption*: implied by I1 "luckily able to get" the plan) |

**Not for:** Advisors or department staff planning which courses and sections to offer; students who want the system to enroll them (it plans, it doesn't register); graduate students with non-standard course structures (*Assumption*: not interviewed).

## Persona

**Jordan, second-year undergraduate.** Juggles required major courses, some electives, and outside commitments that limit when they can be in class (I1). Meets with an advisor before registration to confirm which classes to take now and later (I2), though the advisor doesn't always give a clear answer (I3). **Goals:** get every required class at good times with good professors, without losing an evening to it (I1, I2). **Frustrations:** cross-checking every combination of sections by hand (I1); not being sure which classes to take (I2, I3); spending 2–5 hours and feeling stressed (I1, I2, I3). **Current tools:** advisor meeting, a degree-tracking Excel sheet from freshman year (I2), a paper notebook of candidate times (I1), Rate My Professor (I2), the school's course catalog (I3).

## Current process (as-is)

1. Meet with an advisor to confirm which classes to take this term and in future terms (I2). The advisor may not give a clear answer, so the student looks it up online (I3).
2. Check the personal Excel sheet of required classes, which has to be corrected because requirements change over time (I2).
3. List which classes are required and which are optional this term (I1, I3).
4. Browse the course catalog for the sections offered for each class (I3).
5. Write candidate times for each class in a notebook (I1).
6. Look up professors on Rate My Professor to decide which section to prefer (I2).
7. Combine the candidates by hand, trying combinations until one fits around other commitments (I1, I2, I3).
8. Register for the chosen plan and hope the sections are still open (I1).

## Journey map

```mermaid
journey
  title Student building a term schedule
  section Deciding what to take
    Meet with advisor: 3: Student, Advisor
    Update old Excel requirements sheet: 2: Student
    Sort required vs optional classes: 2: Student
  section Finding sections
    Write candidate times in notebook: 2: Student
    Check professors on Rate My Professor: 3: Student
  section Building the schedule
    Try combinations of class times: 1: Student
    Settle on one plan: 3: Student
  section Registering
    Register and hope sections are open: 3: Student
```

Scores reflect what interviewees called hardest: combining times (I1) and choosing classes (I2, I3).

## Functional requirements

| ID | The system shall... | Priority (Must / Should / Could / Won't) | Source |
|---|---|---|---|
| FR-1 | Let the student set a credit target for next term and pick which still-needed courses to take, with a running credit total | Must | I1, I2, I3; credit target: *Assumption* |
| FR-2 | Show all offered sections for those courses with days and times | Must | I1 |
| FR-3 | Let the student set hard time limits (e.g. no class before 9am) and soft time preferences (e.g. prefer to finish by 5:30pm) | Must | I1, I3 (found times they liked) |
| FR-4 | Generate every schedule that includes one section of each course picked for next term, with no overlaps and no section breaking a hard limit, unless it is the course's only section | Must | I1, I2, I3 (wand: build a schedule that fits their wants) |
| FR-5 | Rank the generated schedules by how well they match the soft preferences, best first, and show which preferences each one misses | Must | I1, I2 |
| FR-6 | Show professor ratings next to each section | Should | I2 |
| FR-7 | Offer backup schedules in case a section is full at registration | Should | I1 |
| FR-8 | Ask for year, expected graduation term, major, concentrations, and minors; show every requirement for the program (including the university core) as a checklist to mark ones already taken; and show requirements remaining and terms left. *Note (2026-12-17): the University Core isn't included yet. The app uses Gonzaga's real School of Business requirements only; core classes such as PHIL 201 can be added with the course search but aren't checked off a core list (see [real-data-spec.md](../specs/real-data-spec.md)).* | Must | I2 (advisor plans this term and future terms; degree sheet goes out of date); I3 (hardest part was finding the classes needed for the major; wand: know exactly which classes they need). Year and graduation term: *Assumption* |
| FR-9 | Export or share a schedule to bring to an advisor meeting | Could | I2 |
| FR-10 | Register the student in classes automatically | Won't | Out of scope (registrar system; not requested) |
| FR-11 | Let the student swap a course to a different section, with a warning if it overlaps or breaks a limit or preference | Must | I2 (chooses sections by professor) |
| FR-12 | Let the student favorite schedules and see all favorites in one list | Must | I1 (wants backups in case a section fills) |
| FR-13 | Let the student create an account and log in to keep their information across devices | Should | *Assumption*; planned for Lab 6 |

## Non-functional requirements

| ID | Category (usability, security, performance, privacy, cost) | Requirement | Source |
|---|---|---|---|
| NFR-1 | Usability | A first-time user can get a valid schedule in under 15 minutes, compared with 2–5 hours today | I1, I2, I3 |
| NFR-2 | Performance | Schedule combinations are generated in under 5 seconds for a typical course load | I1 |
| NFR-3 | Usability | Section data reflects the current term's offerings, with the data date shown | I1 |
| NFR-4 | Privacy | Works without the student's university login or transcript; course plans stay with the student | I2 (personal requirements sheet) |
| NFR-5 | Cost | Free for students to use | *Assumption* |

## Riskiest assumption

**That the main pain is combining class times, so generating schedules automatically saves most of the 2–5 hours.** If most of the time actually goes to deciding *which* classes to take (I2 found that frustrating too, and I3 called finding the classes needed for their major the hardest part, so choosing courses is a major pain, not just fitting times), a schedule generator solves the smaller problem and students won't change their habits.

**How to test:** Before the next registration period, ask 5 students to log their time by step (deciding courses vs. finding sections vs. combining). Then run a concierge test: take each student's course list, hand-build 3 conflict-free options for them, and see whether they register using one and how much time they say it saved. A second risk to check early is whether current section data can be obtained from the catalog at all.

**Second risk:** Degree requirement data for each program must be gathered and kept accurate. v1 uses one sample program to test whether students trust the app's list of needed courses.

## MVP scope

**In:** FR-1 (credit target and course picks), FR-2 (show sections and times), FR-3 (hard limits and soft preferences), FR-4 (generate all valid schedules), FR-5 (rank by soft preferences), FR-8 (degree checklist and requirements remaining), FR-11 (swap sections), FR-12 (favorites).

v1 supports one sample program: Business Administration with Finance and Business Analytics concentrations.

**Out:**

- FR-7 backups: valuable, but only once FR-4 proves students want generated schedules.
- FR-6 professor ratings: students already use Rate My Professor (I2); integrating it adds data-source risk.
- FR-9 sharing: a separate job to validate after the riskiest assumption.
- FR-10 auto-registration: depends on the registrar's system and was not requested.
- FR-13 accounts and login: needs a database, planned for Lab 6.
- Majors, concentrations, and minors other than the sample program, because each needs its own requirement data.
- Term-by-term planning across future semesters.
- Scheduling university core category courses such as Core History; v1 schedules specific courses only.
- Choosing courses automatically to hit the credit target.

## Open questions

- Do students know how many classes they still need to graduate on time, and how do they figure it out?
- How do students decide how many credits to take in a term?
- Can one class count for both Core Math and the business math requirement?
