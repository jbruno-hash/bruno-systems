# Gonzaga course data (for the schedule builder)

Everything was pulled December 10, 2026:
- **Courses (all departments):** Gonzaga University Academic Catalog, 2026-2027 edition (catalog.gonzaga.edu/courses).
- **Class times (all departments):** Gonzaga's public class search (xe.gonzaga.edu), **Spring 2027**.
- **Requirements (School of Business only):** the catalog's School of Business pages.

All class times are real; there are no placeholder sections. Seat counts are left out on purpose: this is a planning tool.

## Files

| File | One row per | What it's for |
|---|---|---|
| `programs.csv` | program | Business majors, concentrations, minors. `parent_program_id` links concentration → major → BBA core. |
| `requirements.csv` | course option inside a requirement group | What a student must take for each business program. |
| `courses.csv` | course | Every catalog course (3,891, all departments): title, credits, level, prerequisites, corequisites, terms offered, restrictions, description. |
| `course_equivalents.csv` | old/alternate code | Courses that count as each other (BMIS 331 → BMIS 301, honors versions, cross-listings). |
| `rules.csv` | rule | Business double-counting and other rules to show or check. |
| `sections_spring2027.csv` | class meeting | Every Spring 2027 section at Gonzaga (2,206 sections). A section that meets at two different times (same `crn`) has two rows. |

## How requirements.csv works

Rows with the same `program_id` + `group_id` form one requirement group.

`rule_type`
- `ALL`: take every option in the group
- `CHOOSE_N`: take `choose_count` of the options
- `CHOOSE_CREDITS`: take options until you reach `credits_required`
- `TEXT`: show the text to the student; the app can't auto-check it

`match_type`
- `COURSE`: one course code
- `COURSE_SET`: several courses that together count as one option, written `ENVS 103 + ENVS 103L`
- `RANGE`: any course in the range, e.g. `ECON 320-340`
- `UPPER_DIV_SUBJECT`: any course at or above that number in the subject, e.g. `ECON 300+`
- `ATTRIBUTE`: a Zagweb attribute (`BU-International`, `BU-Experiential`), stored in `courses.attributes` for the business courses
- `TEXT`: no matching course code (only "Sport Sponsorship and Promotions" is left)

What a Business Administration student needs = `BBA_CORE` + `MAJ_BUAD` + each concentration they pick + any minors.
An Accounting student needs `BBA_CORE` + `MAJ_ACCT`.
Requirements for majors outside the School of Business are not included.

## courses.csv notes

- `credits` is a display value ("3" or "1-3"); use `credits_min` / `credits_max` for math. The section's own `credits` is the real number for that section.
- `level` is `undergraduate` or `graduate` (500+ and all LAW courses).
- `prerequisites` is the catalog's text, e.g. "BFIN 320 with a minimum grade of C". "See Zagweb" means the catalog doesn't list them.
- `terms_offered`: for business courses it was checked by hand. For other departments it was read automatically from the end of the description ("Fall and Spring", "Spring only"), so treat it as a hint. Blank means unknown.
- `status = legacy` marks old business courses no longer in the catalog (BMIS 331, 441, 444), kept so students can check them off.
- 26 courses appear in the Spring 2027 class search but not in the catalog (mostly special topics); they're included with a note.

## sections_spring2027.csv notes

- `campus`: mostly `Main`; also `Florence` (study abroad) and a few distance/off-campus programs. Most students should only see `Main`.
- `level` and `business_school` are copied onto each section for easy filtering.
- Some sections have no days/times (online asynchronous, internships, directed study). They can't conflict with anything.
- Several business requirement courses have **no** Spring 2027 section on main campus (for example OPER 440, OPER 348, BMIS 447, MGMT 400, MGMT 405, ECON 301, ECON 352, BFIN 324, BFIN 327). That's real: they aren't offered this term.

## Check these before you trust them (verify_status = VERIFY in programs.csv)

1. **Business Analytics.** The catalog page wouldn't show its requirements table. Built from the catalog PDF and switched to the new BMIS 301/302 numbers. BMIS 445 may become optional.
2. **Operations and Supply Chain Management.** Same problem; built from the PDF.
3. **Sustainable Business and General Business minors.** The catalog gives two different credit totals for each.

## Rebuilding

`build_data.py` (business programs and requirements), then `build_all.py` (merges `catalog_all.json` and `raw_spring2027_all.txt`). Both raw files are included.
