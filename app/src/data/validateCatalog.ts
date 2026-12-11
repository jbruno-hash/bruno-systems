// Checks that the CSV files agree with each other before the app uses them.
// Fails loudly: one error listing every problem, so a bad course code in a requirement or a
// section never turns into a silently missing course.
import type { CatalogData } from "./catalog";

/** Every problem found, in words. Empty when the catalog is fine. */
export function catalogProblems(data: CatalogData): string[] {
  const problems: string[] = [];
  const courseCodes = new Set<string>();
  for (const c of data.courses) {
    if (courseCodes.has(c.code)) problems.push(`courses.csv lists ${c.code} twice`);
    courseCodes.add(c.code);
  }
  const programIds = new Set(data.programs.map((p) => p.id));

  for (const p of data.programs) {
    if (p.parentId && !programIds.has(p.parentId)) {
      problems.push(`programs.csv: ${p.id} has parent ${p.parentId}, which isn't in programs.csv`);
    }
  }

  for (const g of data.requirements) {
    if (!programIds.has(g.programId)) {
      problems.push(`requirements.csv: program ${g.programId} (group ${g.groupId}) isn't in programs.csv`);
    }
    for (const option of g.options) {
      for (const code of option.codes) {
        if (!courseCodes.has(code)) {
          problems.push(`requirements.csv: ${g.programId} / ${g.groupId} names ${code}, which isn't in courses.csv`);
        }
      }
    }
  }

  for (const s of data.sections) {
    if (!courseCodes.has(s.courseCode)) {
      problems.push(`sections file: CRN ${s.crn} is for ${s.courseCode}, which isn't in courses.csv`);
    }
  }

  for (const e of data.equivalents) {
    if (!courseCodes.has(e.countsAs)) {
      problems.push(`course_equivalents.csv: ${e.code} counts as ${e.countsAs}, which isn't in courses.csv`);
    }
  }
  return problems;
}

/** Throws when anything is wrong. The message lists the first 25 problems. */
export function assertValidCatalog(data: CatalogData): void {
  const problems = catalogProblems(data);
  if (problems.length === 0) return;
  const more = problems.length > 25 ? `\n...and ${problems.length - 25} more` : "";
  throw new Error(`The course data has ${problems.length} problem(s):\n- ${problems.slice(0, 25).join("\n- ")}${more}`);
}
