// Which requirements apply to the student, which taken courses count toward each group, and
// what's still needed (S1-1 to S1-4, S1-7). Everything comes from programs.csv, requirements.csv,
// course_equivalents.csv and rules.csv (see data/gonzaga_business_data/README.md).
//
// A student needs BBA_CORE + their major + each concentration + each minor. Each taken course is
// counted at most once per program, and across programs only where rules.csv allows it.
import { type Catalog, getCatalog, sectionsFor } from "@/data/catalog";
import { termsLeft } from "./terms";
import type { Course, Program, ProgramRule, RequirementGroup, RequirementOption, StudentProfile, TakenCourses } from "./types";

export const BBA_CORE = "BBA_CORE";
export const BUSINESS_ADMINISTRATION = "MAJ_BUAD";
export const ACCOUNTING = "MAJ_ACCT";

/** The most courses a term before the "check your graduation date" warning (S1-7). */
export const MAX_COURSES_PER_TERM = 6;

// ---------- The rules in rules.csv that the app checks ----------
// rules.csv is written in words, so these constants say which groups and programs each rule is about.

/** R6: a concentration course can't also count for these Business Administration groups. */
const NO_CONCENTRATION_COURSES_GROUPS = ["broad", "intl_exp"];
/** Business Administration's "Concentration" group: done once the student picks a concentration. */
const CONCENTRATION_GROUP = "conc";
/** R4/R5: the Broadening group is only needed with a single concentration. */
const SINGLE_CONCENTRATION_ONLY_GROUP = "broad";
/** R7: International Business shares no courses with another concentration; others share at most one. */
const NO_SHARING_CONCENTRATION = "CON_INTB";
const MAX_SHARED_BETWEEN_CONCENTRATIONS = 1;
/** R10: MIS + Business Analytics replaces BMIS 302 in MIS with BMIS 443. */
const MIS = "CON_MIS";
const BUSINESS_ANALYTICS = "CON_BUAN";
/** R9: at most this many credits of a minor may double count with business programs. */
const MAX_MINOR_SHARED_CREDITS = 6;
/** R12: no upper-division double counting between business programs and this minor. */
const NO_UPPER_SHARING_MINOR = "MIN_SUST";
/** R11: at most 6 credits from one department in this concentration. */
const ONE_DEPARTMENT_LIMIT = { program: "CON_LPP", credits: 6 };

// ---------- Programs ----------

/** The one note under the program choices (instead of a badge per program). */
export const CATALOG_NOTE = "Requirements are from Gonzaga's 2026–27 catalog. Confirm your plan with your advisor.";

/** The student's programs in the order they're shown: core, major, concentrations, minors. */
export function programIdsFor(profile: StudentProfile): string[] {
  const catalog = getCatalog();
  if (!catalog.programById.has(profile.major)) return [];
  return [BBA_CORE, profile.major, ...profile.concentrations, ...profile.minors].filter((id) => catalog.programById.has(id));
}

/** "Finance concentration", "Economics minor", "Accounting major". */
export function programTitle(program: Program): string {
  if (program.type === "degree_core") return "Business core (BBA)";
  return `${program.name} ${program.type}`;
}

/** The rules from rules.csv that apply to one program. */
export function rulesFor(programId: string, catalog: Catalog = getCatalog()): ProgramRule[] {
  const program = catalog.programById.get(programId);
  return catalog.rules.filter((r) => r.appliesTo === programId || (r.appliesTo === "ALL_MINORS" && program?.type === "minor"));
}

/**
 * The program's requirement groups, with R10 applied: a student doing MIS and Business Analytics
 * takes BMIS 443 instead of BMIS 302 in MIS.
 */
export function groupsFor(programId: string, profile: StudentProfile, catalog: Catalog = getCatalog()): RequirementGroup[] {
  const groups = catalog.groupsByProgram.get(programId) ?? [];
  if (programId !== MIS || !profile.concentrations.includes(BUSINESS_ANALYTICS)) return groups;
  return groups.map((g) => ({
    ...g,
    options: g.options.map((o) =>
      o.matchType === "COURSE" && o.text === "BMIS 302"
        ? { ...o, text: "BMIS 443", codes: ["BMIS 443"], note: "With Business Analytics, BMIS 443 replaces BMIS 302 (rule R10)." }
        : o,
    ),
  }));
}

// ---------- Matching courses to options ----------

/** "322" -> 322, "429A" -> 429. */
const courseNumber = (course: Course) => parseInt(course.number, 10);

/** For RANGE ("ECON 320-340"), UPPER_DIV_SUBJECT ("ECON 300+") and ATTRIBUTE ("BU-International"). */
export function patternMatches(option: RequirementOption, course: Course): boolean {
  if (option.matchType === "ATTRIBUTE") return course.attributes.includes(option.text);
  if (option.matchType === "RANGE") {
    const m = /^([A-Z]+) (\d+)-(\d+)$/.exec(option.text);
    return !!m && course.subject === m[1] && courseNumber(course) >= Number(m[2]) && courseNumber(course) <= Number(m[3]);
  }
  if (option.matchType === "UPPER_DIV_SUBJECT") {
    const m = /^([A-Z]+) (\d+)\+$/.exec(option.text);
    return !!m && course.subject === m[1] && courseNumber(course) >= Number(m[2]);
  }
  return false;
}

const isPattern = (o: RequirementOption) => o.matchType === "RANGE" || o.matchType === "UPPER_DIV_SUBJECT" || o.matchType === "ATTRIBUTE";

/** The option in plain words. */
export function optionText(option: RequirementOption): string {
  switch (option.matchType) {
    case "RANGE": {
      const [subject, range] = option.text.split(" ");
      return `Any ${subject} course numbered ${range.replace("-", "–")}`;
    }
    case "UPPER_DIV_SUBJECT": {
      const [subject, from] = option.text.split(" ");
      return `Any ${subject} course numbered ${from.replace("+", "")} or above`;
    }
    case "ATTRIBUTE":
      return `Any course with the ${option.text} attribute`;
    default:
      return option.text;
  }
}

/** The group's rule in plain words: "Take all", "Choose 1 of", "3 credits from". */
export function ruleText(group: RequirementGroup): string {
  switch (group.rule) {
    case "ALL":
      return "Take all";
    case "CHOOSE_N":
      return `Choose ${group.chooseCount} of`;
    case "CHOOSE_CREDITS": {
      const { min, max } = group.credits ?? { min: 0, max: 0 };
      if (min === max) return `${max} credits from`;
      return min === 0 ? `Up to ${max} credits from` : `${min}–${max} credits from`;
    }
    case "TEXT":
      return "Check with your advisor";
  }
}

/** True for Business Administration's "Choose one concentration (CON_*)" group. */
export function isConcentrationGroup(group: RequirementGroup): boolean {
  return group.programId === BUSINESS_ADMINISTRATION && group.groupId === CONCENTRATION_GROUP;
}

/** The names of the student's concentrations, e.g. ["Finance", "Business Analytics"]. */
export function concentrationNames(profile: StudentProfile, catalog: Catalog = getCatalog()): string[] {
  return profile.concentrations.flatMap((id) => catalog.programById.get(id)?.name ?? []);
}

/** The rule label shown next to a group on the checklist, or null to show none ("Not needed" groups). */
export function groupRuleText(g: GroupResult): string | null {
  if (g.status === "not-needed") return null;
  if (isConcentrationGroup(g.group)) return "Choose 1 or more";
  return ruleText(g.group);
}

/** Credits a taken course is worth when counting toward a credits group. */
export function courseCredits(code: string, catalog: Catalog = getCatalog()): number {
  const course = catalog.courseByCode.get(code);
  if (!course) return 3;
  return course.creditsMin > 0 ? course.creditsMin : course.creditsMax || 3;
}

/**
 * The real catalog courses an option stands for: its codes for COURSE and COURSE_SET; for a range,
 * subject or attribute, every active undergraduate course that matches.
 */
export function coursesForOption(option: RequirementOption, catalog: Catalog = getCatalog()): string[] {
  if (!isPattern(option)) return option.codes;
  return catalog.courses
    .filter((c) => c.status === "active" && c.level === "undergraduate" && patternMatches(option, c))
    .map((c) => c.code);
}

// ---------- Evaluating the student's programs ----------

export type GroupStatus = "complete" | "partial" | "not-started" | "advisor" | "not-needed";

export const STATUS_TEXT: Record<GroupStatus, string> = {
  complete: "Complete",
  partial: "Partly complete",
  "not-started": "Not started",
  advisor: "Check with your advisor",
  "not-needed": "Not needed",
};

export interface GroupResult {
  group: RequirementGroup;
  status: GroupStatus;
  /** Which taken courses count here, per option. A course listed may count as the option's code (equivalents). */
  counted: { option: RequirementOption; codes: string[] }[];
  /** How much is done and needed, in `unit`s. */
  have: number;
  needed: number;
  unit: "courses" | "credits";
  /** Why a taken course that matches doesn't count here, or other notes, in words. */
  messages: string[];
}

export interface ProgramResult {
  program: Program;
  groups: GroupResult[];
  rules: ProgramRule[];
}

/** The taken code that counts as `code`: itself, or a course listed as its equivalent. */
export function takenAs(code: string, taken: Set<string>, catalog: Catalog = getCatalog()): string | null {
  if (taken.has(code)) return code;
  return (catalog.equivalentsOf.get(code) ?? []).find((c) => taken.has(c)) ?? null;
}

interface Usage {
  /** program id -> taken codes it uses */
  byProgram: Map<string, Set<string>>;
  /** "CON_A|CON_B" -> how many courses the two concentrations share */
  sharedPairs: Map<string, number>;
  /** minor id -> credits it shares with business programs */
  minorShared: Map<string, number>;
}

const pairKey = (a: string, b: string) => [a, b].sort().join("|");

/**
 * Can `program` count `code`, given where it's already counted? Returns null when it can, or the
 * reason it can't. Rules: R6, R7, R9, R12 (see the constants at the top).
 */
function blockedBy(code: string, program: Program, group: RequirementGroup, usage: Usage, catalog: Catalog): string | null {
  const usedIn = [...usage.byProgram].filter(([, codes]) => codes.has(code)).map(([id]) => catalog.programById.get(id)!);
  if (usedIn.some((p) => p.id === program.id)) return `${code} already counts in another ${programTitle(program)} group.`;

  if (program.id === BUSINESS_ADMINISTRATION && NO_CONCENTRATION_COURSES_GROUPS.includes(group.groupId)) {
    const concentration = usedIn.find((p) => p.type === "concentration");
    if (concentration) return `${code} counts for ${concentration.name}, so it can't also count here (rule R6).`;
  }

  if (program.type === "concentration") {
    for (const other of usedIn.filter((p) => p.type === "concentration")) {
      if (program.id === NO_SHARING_CONCENTRATION || other.id === NO_SHARING_CONCENTRATION) {
        return `${code} counts for ${other.name}; International Business shares no courses (rule R7).`;
      }
      if ((usage.sharedPairs.get(pairKey(program.id, other.id)) ?? 0) >= MAX_SHARED_BETWEEN_CONCENTRATIONS) {
        return `${code} counts for ${other.name}, and only one course may count for two concentrations (rule R7).`;
      }
    }
  }

  if (program.type === "minor" && usedIn.some((p) => p.type !== "minor")) {
    const course = catalog.courseByCode.get(code);
    if (program.id === NO_UPPER_SHARING_MINOR && course && courseNumber(course) >= 300) {
      return `${code} counts for your business program; upper-division courses can't double count with this minor (rule R12).`;
    }
    if ((usage.minorShared.get(program.id) ?? 0) + courseCredits(code, catalog) > MAX_MINOR_SHARED_CREDITS) {
      return `${code} counts for your business program, and at most 6 minor credits may double count (rule R9).`;
    }
  }
  return null;
}

/** Records that `program` counts `code`, updating the R7 and R9 counters. */
function recordUse(code: string, program: Program, usage: Usage, catalog: Catalog): void {
  for (const [id, codes] of usage.byProgram) {
    if (!codes.has(code) || id === program.id) continue;
    const other = catalog.programById.get(id)!;
    if (program.type === "concentration" && other.type === "concentration") {
      const key = pairKey(program.id, id);
      usage.sharedPairs.set(key, (usage.sharedPairs.get(key) ?? 0) + 1);
    }
  }
  if (program.type === "minor" && [...usage.byProgram].some(([id, codes]) => codes.has(code) && catalog.programById.get(id)!.type !== "minor")) {
    usage.minorShared.set(program.id, (usage.minorShared.get(program.id) ?? 0) + courseCredits(code, catalog));
  }
  if (!usage.byProgram.has(program.id)) usage.byProgram.set(program.id, new Set());
  usage.byProgram.get(program.id)!.add(code);
}

function evaluateGroup(
  group: RequirementGroup,
  program: Program,
  profile: StudentProfile,
  taken: Set<string>,
  usage: Usage,
  catalog: Catalog,
): GroupResult {
  const unit = group.rule === "CHOOSE_CREDITS" ? "credits" : "courses";
  const needed =
    group.rule === "ALL" ? group.options.length : group.rule === "CHOOSE_N" ? (group.chooseCount ?? 1) : (group.credits?.min ?? 0);
  const result: GroupResult = { group, status: "not-started", counted: [], have: 0, needed, unit, messages: [] };

  if (group.rule === "TEXT") {
    if (isConcentrationGroup(group)) {
      // Picked in the Program step, so the app can check it (no course count: needed stays 0).
      result.status = profile.concentrations.length > 0 ? "complete" : "not-started";
      return result;
    }
    const onlyOne = program.id === BUSINESS_ADMINISTRATION && group.groupId === SINGLE_CONCENTRATION_ONLY_GROUP;
    result.status = onlyOne && profile.concentrations.length >= 2 ? "not-needed" : "advisor";
    if (result.status === "not-needed") result.messages.push("Not needed with two or more concentrations (rule R5).");
    return result;
  }

  const deptCredits = new Map<string, number>(); // R11
  const full = () => (unit === "credits" ? result.have >= (group.credits?.max ?? needed) : result.have >= needed);

  /** Tries to count `code` here. Returns true if it now counts. */
  const tryCount = (code: string, option: RequirementOption): boolean => {
    if (result.counted.some((c) => c.codes.includes(code))) return false; // already counts in this group
    const reason = blockedBy(code, program, group, usage, catalog);
    if (reason) {
      // A range like "ECON 300+" sees every ECON course taken; don't list the ones this program already uses.
      const sameProgram = usage.byProgram.get(program.id)?.has(code);
      if (!(isPattern(option) && sameProgram) && !result.messages.includes(reason)) result.messages.push(reason);
      return false;
    }
    if (program.id === ONE_DEPARTMENT_LIMIT.program) {
      const subject = code.split(" ")[0];
      const credits = (deptCredits.get(subject) ?? 0) + courseCredits(code, catalog);
      if (credits > ONE_DEPARTMENT_LIMIT.credits) {
        result.messages.push(`${code} would be more than 6 credits from ${subject} (rule R11).`);
        return false;
      }
      deptCredits.set(subject, credits);
    }
    recordUse(code, program, usage, catalog);
    const entry = result.counted.find((c) => c.option === option);
    if (entry) entry.codes.push(code);
    else result.counted.push({ option, codes: [code] });
    return true;
  };

  for (const option of group.options) {
    if (full()) break;
    if (option.matchType === "TEXT") continue; // can't be auto-checked
    if (isPattern(option)) {
      // A range, subject or attribute option can be met by several different courses.
      for (const code of [...taken].sort()) {
        if (full()) break;
        const course = catalog.courseByCode.get(code);
        if (course && patternMatches(option, course) && tryCount(code, option)) {
          result.have += unit === "credits" ? courseCredits(code, catalog) : 1;
        }
      }
      continue;
    }
    // COURSE or COURSE_SET: every code must be taken (or an equivalent of it).
    const takenCodes = option.codes.map((c) => takenAs(c, taken, catalog));
    if (takenCodes.some((c) => c === null)) continue;
    const codes = takenCodes as string[];
    if (codes.every((c) => blockedBy(c, program, group, usage, catalog) === null)) {
      codes.forEach((c) => tryCount(c, option));
      result.have += unit === "credits" ? codes.reduce((sum, c) => sum + courseCredits(c, catalog), 0) : 1;
    } else {
      for (const c of codes) {
        const reason = blockedBy(c, program, group, usage, catalog);
        if (reason && !result.messages.includes(reason)) result.messages.push(reason);
      }
    }
  }

  result.status = result.have >= needed ? "complete" : result.have > 0 ? "partial" : "not-started";
  return result;
}

/**
 * Every requirement group for the student's programs, with what counts and what's left.
 * Programs are checked core first, then concentrations (in the order picked), then the major,
 * then minors, so the R6 and R7 limits apply in that order. Results come back in display order.
 */
export function evaluate(profile: StudentProfile, takenCourses: TakenCourses, catalog: Catalog = getCatalog()): ProgramResult[] {
  const ids = programIdsFor(profile);
  const taken = new Set(takenCourses);
  const usage: Usage = { byProgram: new Map(), sharedPairs: new Map(), minorShared: new Map() };
  const programs = ids.map((id) => catalog.programById.get(id)!);
  const order = [
    ...programs.filter((p) => p.type === "degree_core"),
    ...programs.filter((p) => p.type === "concentration"),
    ...programs.filter((p) => p.type === "major"),
    ...programs.filter((p) => p.type === "minor"),
  ];
  const results = new Map<string, ProgramResult>();
  for (const program of order) {
    results.set(program.id, {
      program,
      groups: groupsFor(program.id, profile, catalog).map((g) => evaluateGroup(g, program, profile, taken, usage, catalog)),
      rules: rulesFor(program.id, catalog),
    });
  }
  return ids.map((id) => results.get(id)!);
}

/** True when a group still needs courses and the app can tell which (not TEXT, not done). */
export const isOpen = (g: GroupResult) => g.status === "partial" || g.status === "not-started";

/** Courses still needed in a group: about how many courses' worth (3 credits each for a credits group). */
export function coursesLeft(g: GroupResult): number {
  if (!isOpen(g)) return 0;
  const left = g.needed - g.have;
  return g.unit === "credits" ? Math.ceil(left / 3) : left;
}

/**
 * The courses a student could take for an open group: options not yet counted, not taken (or
 * covered by an equivalent), as real course codes. Range, subject and attribute options list only
 * courses offered next term, since a list of every ECON course would be no help for scheduling.
 */
export function candidateCourses(g: GroupResult, takenCourses: TakenCourses, florence = false, catalog: Catalog = getCatalog()): string[] {
  if (!isOpen(g)) return [];
  const taken = new Set(takenCourses);
  const countedOptions = new Set(g.counted.map((c) => c.option));
  const codes: string[] = [];
  for (const option of g.group.options) {
    if (option.matchType === "TEXT") continue;
    if (!isPattern(option) && countedOptions.has(option)) continue;
    let list = coursesForOption(option, catalog);
    if (isPattern(option)) list = list.filter((c) => sectionsFor(c, florence).length > 0);
    for (const code of list) if (!takenAs(code, taken, catalog) && !codes.includes(code)) codes.push(code);
  }
  return codes;
}

// ---------- The checklist header (S1-2, S1-7) ----------

/** "14 courses left over 3 terms" (S1-2). */
export function leftText(left: number, terms: number): string {
  return `${left} course${left === 1 ? "" : "s"} left over ${terms} term${terms === 1 ? "" : "s"}`;
}

/** True when the courses left need more than 6 a term (S1-7). */
export function tooManyPerTerm(left: number, terms: number): boolean {
  return terms > 0 && left / terms > MAX_COURSES_PER_TERM;
}

/** Everything the checklist needs, for one student. */
export function progressFor(profile: StudentProfile, taken: TakenCourses) {
  const programs = evaluate(profile, taken);
  const left = programs.flatMap((p) => p.groups).reduce((sum, g) => sum + coursesLeft(g), 0);
  const terms = profile.graduationTerm ? termsLeft(profile.graduationTerm) : 0;
  return { programs, left, terms, text: leftText(left, terms), tooMany: tooManyPerTerm(left, terms) };
}
