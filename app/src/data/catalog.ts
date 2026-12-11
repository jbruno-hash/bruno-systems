// The course catalog the whole app reads: courses, programs, requirements, rules, equivalents
// and sections, built once from the CSV files in data/gonzaga_business_data and indexed by course code.
//
// How it gets here:
// - On the server, loadFromDisk.ts reads and checks the CSVs; /api/catalog sends the result.
// - In the browser, catalogClient.ts fetches /api/catalog once and calls setCatalog().
// - In tests, setCatalog() is given a small sample (src/test/sampleCatalog.ts) or the real files.
// After that, any code can call getCatalog(), sectionsFor() or findCourse().
import type { Course, Equivalent, Program, ProgramRule, RequirementGroup, Section } from "@/lib/types";

/** Everything read from the CSVs, as plain data (this is what /api/catalog sends). */
export interface CatalogData {
  courses: Course[];
  programs: Program[];
  requirements: RequirementGroup[];
  equivalents: Equivalent[];
  rules: ProgramRule[];
  sections: Section[];
  /** The term the sections are for, e.g. "Spring 2027". */
  sectionsTerm: string;
}

/** CatalogData plus lookups by course code and program id, built once. */
export interface Catalog extends CatalogData {
  courseByCode: Map<string, Course>;
  programById: Map<string, Program>;
  groupsByProgram: Map<string, RequirementGroup[]>;
  /** Every section of a course, all campuses and levels. */
  sectionsByCourse: Map<string, Section[]>;
  sectionByCrn: Map<string, Section>;
  /** Codes that count as each other, both ways: "BMIS 331" -> ["BMIS 301"], "BMIS 301" -> ["BMIS 331"]. */
  equivalentsOf: Map<string, string[]>;
  /** Lower-case "code title" for the course search box. */
  searchText: Map<string, string>;
}

const push = <K, V>(map: Map<K, V[]>, key: K, value: V) => {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
};

export function buildCatalog(data: CatalogData): Catalog {
  const sectionsByCourse = new Map<string, Section[]>();
  for (const s of data.sections) push(sectionsByCourse, s.courseCode, s);

  const groupsByProgram = new Map<string, RequirementGroup[]>();
  for (const g of data.requirements) push(groupsByProgram, g.programId, g);

  const equivalentsOf = new Map<string, string[]>();
  for (const e of data.equivalents) {
    push(equivalentsOf, e.code, e.countsAs);
    push(equivalentsOf, e.countsAs, e.code);
  }

  return {
    ...data,
    courseByCode: new Map(data.courses.map((c) => [c.code, c])),
    programById: new Map(data.programs.map((p) => [p.id, p])),
    groupsByProgram,
    sectionsByCourse,
    sectionByCrn: new Map(data.sections.map((s) => [s.crn, s])),
    equivalentsOf,
    searchText: new Map(data.courses.map((c) => [c.code, `${c.code} ${c.title}`.toLowerCase()])),
  };
}

// ---------- The active catalog ----------

let active: Catalog | null = null;

export function setCatalog(catalog: Catalog | CatalogData | null): void {
  active = catalog === null ? null : "courseByCode" in catalog ? catalog : buildCatalog(catalog);
}

export function hasCatalog(): boolean {
  return active !== null;
}

/** The loaded catalog. Throws if nothing has loaded it yet (a bug: pages wait for it first). */
export function getCatalog(): Catalog {
  if (!active) throw new Error("The course catalog isn't loaded yet.");
  return active;
}

// ---------- Lookups used across the app ----------

/** Which sections a student sees. Main campus, undergraduate, unless they're studying in Florence. */
export const MAIN_CAMPUS = "Main";
export const FLORENCE_CAMPUS = "Florence";
export const STUDENT_LEVEL = "undergraduate";

/**
 * The course's sections the student can take next term: undergraduate sections on the main campus,
 * or only Florence sections when `florence` is on. Empty when the course isn't offered.
 */
export function sectionsFor(courseCode: string, florence = false): Section[] {
  const campus = florence ? FLORENCE_CAMPUS : MAIN_CAMPUS;
  return (getCatalog().sectionsByCourse.get(courseCode) ?? []).filter((s) => s.campus === campus && s.level === STUDENT_LEVEL);
}

export function findCourse(courseCode: string): Course | undefined {
  return getCatalog().courseByCode.get(courseCode);
}

/** A short name for one section, e.g. "BMIS 445-01". */
export function sectionName(section: Section): string {
  return `${section.courseCode}-${section.sectionId}`;
}

/** "BFIN 322 · Intermediate Finance", or just the code when the catalog doesn't know it. */
export function courseLabel(code: string): string {
  const course = findCourse(code);
  return course ? `${code} · ${course.title}` : code;
}

/**
 * Courses whose code or title matches every word typed, codes that start with the text first.
 * "phil 2" finds PHIL 201...; "ethics" finds courses with "ethics" in the title.
 */
export function searchCourses(query: string, limit = 20): Course[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const catalog = getCatalog();
  const compact = query.toLowerCase().replace(/\s+/g, "");
  const starts: Course[] = [];
  const contains: Course[] = [];
  for (const course of catalog.courses) {
    const text = catalog.searchText.get(course.code)!;
    if (course.code.toLowerCase().replace(" ", "").startsWith(compact)) starts.push(course);
    else if (words.every((w) => text.includes(w))) contains.push(course);
    if (starts.length >= limit) break;
  }
  return [...starts, ...contains].slice(0, limit);
}
