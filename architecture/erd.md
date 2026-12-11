# Entity-relationship diagram

Database design for Lab 6 (Supabase). Every table has a `user_id` that points to the Supabase
user (`auth.users`) who owns the row, so every table can use the same row level security rule:
`user_id = auth.uid()`. Each user gets their own copy of the course catalog and requirements.
Generated schedules are computed by the app and not stored; only favorited schedules are saved.

Every `id` column is a `uuid` that defaults to `gen_random_uuid()`.

Key: `PK` = primary key, `FK` = foreign key, `UK` = part of a unique constraint (see the list
below the diagram). `||--o{` = one to zero-or-more, `||--o|` = one to zero-or-one.

```mermaid
erDiagram
    AUTH_USERS {
        uuid id PK "Supabase sign-in user"
    }

    STUDENT_PROFILE {
        uuid id PK
        uuid user_id FK, UK "one profile per user"
        text year "e.g. second-year"
        text graduation_term "e.g. Spring 2028"
        text major
        int setup_step "setup wizard step, 1 to 5"
        boolean setup_done
    }

    STUDENT_PROGRAM {
        uuid id PK
        uuid user_id FK
        text kind "concentration or minor"
        text name
    }

    COURSE {
        uuid id PK
        uuid user_id FK, UK "unique with code"
        text code UK "e.g. BFIN 322"
        text title
        int credits
    }

    SECTION {
        uuid id PK
        uuid user_id FK
        uuid course_id FK, UK "unique with section_code"
        text section_code UK "e.g. 01"
        text days "e.g. MWF, TR"
        time start_time
        time end_time
        date data_as_of "date the section data was current (NFR-3)"
    }

    REQUIREMENT {
        uuid id PK
        uuid user_id FK, UK "unique with key"
        text key UK "matches the app's requirement id, e.g. bfin-322"
        text label
        text group_name "university core, business core, finance, business analytics"
        text type "course, chooseOne, category"
        int credits "nullable; only for chooseOne and category"
    }

    REQUIREMENT_COURSE {
        uuid id PK
        uuid user_id FK
        uuid requirement_id FK, UK "unique with course_id"
        uuid course_id FK, UK
    }

    TAKEN_REQUIREMENT {
        uuid id PK
        uuid user_id FK, UK "unique with requirement_id and course_id"
        uuid requirement_id FK, UK
        uuid course_id FK, UK "nullable; only for choose-one"
    }

    NEXT_TERM_PLAN {
        uuid id PK
        uuid user_id FK, UK "one plan per user"
        text term "e.g. Spring 2027"
        int credit_target
    }

    PLANNED_COURSE {
        uuid id PK
        uuid user_id FK
        uuid plan_id FK, UK "unique with course_id"
        uuid course_id FK, UK
    }

    TIME_LIMIT {
        uuid id PK
        uuid user_id FK
        text kind "hard or soft"
        text days
        time start_time
        time end_time
        text label
    }

    FAVORITE_SCHEDULE {
        uuid id PK
        uuid user_id FK
        text name
        text term
    }

    FAVORITE_SCHEDULE_SECTION {
        uuid id PK
        uuid user_id FK
        uuid favorite_schedule_id FK, UK "unique with section_id"
        uuid section_id FK, UK
    }

    %% Ownership: every row belongs to one user
    AUTH_USERS ||--o| STUDENT_PROFILE : "has"
    AUTH_USERS ||--o{ STUDENT_PROGRAM : "has"
    AUTH_USERS ||--o{ COURSE : "owns"
    AUTH_USERS ||--o{ SECTION : "owns"
    AUTH_USERS ||--o{ REQUIREMENT : "owns"
    AUTH_USERS ||--o{ REQUIREMENT_COURSE : "owns"
    AUTH_USERS ||--o{ TAKEN_REQUIREMENT : "checked off"
    AUTH_USERS ||--o| NEXT_TERM_PLAN : "has"
    AUTH_USERS ||--o{ PLANNED_COURSE : "owns"
    AUTH_USERS ||--o{ TIME_LIMIT : "sets"
    AUTH_USERS ||--o{ FAVORITE_SCHEDULE : "saves"
    AUTH_USERS ||--o{ FAVORITE_SCHEDULE_SECTION : "owns"

    %% Catalog and requirements
    COURSE ||--o{ SECTION : "offered as"
    REQUIREMENT ||--o{ REQUIREMENT_COURSE : "met by"
    COURSE ||--o{ REQUIREMENT_COURSE : "meets"
    REQUIREMENT ||--o{ TAKEN_REQUIREMENT : "taken as"
    COURSE |o--o{ TAKEN_REQUIREMENT : "chosen for"

    %% Next term plan
    NEXT_TERM_PLAN ||--o{ PLANNED_COURSE : "includes"
    COURSE ||--o{ PLANNED_COURSE : "picked in"

    %% Favorites
    FAVORITE_SCHEDULE ||--o{ FAVORITE_SCHEDULE_SECTION : "contains"
    SECTION ||--o{ FAVORITE_SCHEDULE_SECTION : "used in"
```

## Unique constraints

- `student_profile (user_id)`: one profile per user
- `next_term_plan (user_id)`: one plan per user
- `taken_requirement (user_id, requirement_id, course_id)`, nulls not distinct: a requirement (or one
  choose-one option) is checked off at most once
- `requirement (user_id, key)`: each app requirement id appears at most once in each user's copy
- `planned_course (plan_id, course_id)`: a course is picked at most once per plan
- `favorite_schedule_section (favorite_schedule_id, section_id)`: a section appears at most once
  in a favorite
- `section (course_id, section_code)`: section codes are unique within a course
- `requirement_course (requirement_id, course_id)`: a course is linked to a requirement at most once
- `course (user_id, code)`: a course code appears at most once in each user's catalog

## Normalization changes

### 1. uuid for every id column
The lab instructions wanted uuids, while Claude Code first made IDs plain numbers (1, 2, 3), which are not uuids.

### 2. user_id on every table, including the catalog tables
Every table stores which student owns it so the security rule can work, even though it means each student gets their own copy of the catalog.

### 3. user_id kept on the child tables
A section already knows its owner through its course, so storing user_id again is a little repetitive, but keeping it makes the security rule simpler.

### 4. days and term fields kept as text
"MWF" and "Spring 2028" stay as simple words because the app doesn't need to split them up.

### 5. requirement.credits nullable, only for chooseOne and category
Credits for a single course are now stored only on the course, so the number can't be saved twice and disagree.

### 6. Unique constraints added
The database now blocks duplicates, like two profiles for one student.

### 7. data_as_of added to section
Each section saves the date its info was last updated.

### 8. Unique constraint on requirement_course (requirement_id, course_id)
The same course can't be linked to the same requirement twice.

### 9. Unique constraint on course (user_id, code)
A student's catalog can't have two copies of the same course.

### 10. requirement.key added
Each requirement has a stable key so the app can always match it correctly, even if two labels look the same or a label changes.

### 11. setup_step and setup_done added to student_profile
The student's setup progress is saved in the database, so it follows them to another device.

### 12. course_id added to taken_requirement
For "choose one" requirements, the app remembers which course the student actually picked.

## Migration 001: saving by course code and CRN (real Gonzaga data)

Since the `real-gonzaga-data` branch, the course catalog (about 3,900 courses, 2,200 Spring 2027
sections, and the School of Business requirements) is read from the CSV files in
`app/data/gonzaga_business_data`, not copied into each user's rows. The per-user copy couldn't hold
the real data: online sections have no times, some sections meet twice under one CRN, credits can be
0, and requirement groups aren't limited to four fixed names.

`migrations/001_real_gonzaga_data.sql` adds (and `001_real_gonzaga_data_rollback.sql` removes):

```mermaid
erDiagram
    AUTH_USERS ||--o{ TAKEN_COURSE : "has taken"
    NEXT_TERM_PLAN ||--o{ PLANNED_COURSE_CODE : picks
    FAVORITE_SCHEDULE ||--o{ FAVORITE_SCHEDULE_CRN : contains

    TAKEN_COURSE {
        uuid id PK
        uuid user_id FK, UK
        text course_code UK "e.g. BMIS 331"
    }
    PLANNED_COURSE_CODE {
        uuid id PK
        uuid user_id FK
        uuid plan_id FK, UK
        text course_code UK
    }
    FAVORITE_SCHEDULE_CRN {
        uuid id PK
        uuid user_id FK
        uuid favorite_schedule_id FK, UK
        text crn UK "one section, even if it meets twice"
    }
    NEXT_TERM_PLAN {
        boolean studying_in_florence "new column, default false"
    }
```

- `student_profile.major` and `student_program.name` now hold `program_id`s from `programs.csv`
  (e.g. `MAJ_BUAD`, `CON_FINC`, `MIN_ECON`).
- The migration is additive: `course`, `section`, `requirement`, `requirement_course`,
  `taken_requirement`, `planned_course` and `favorite_schedule_section` stay in place (and `seed.sql`
  still fills them), but the app no longer reads or writes them. They can be dropped in a later
  migration once the branch is merged.
- Course codes and CRNs aren't foreign keys: they point at rows in the CSV files, not the database.
  If a newer sections file drops a CRN, that section is skipped when a favorite is loaded.
