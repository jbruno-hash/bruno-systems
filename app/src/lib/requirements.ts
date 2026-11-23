// Which requirements apply to the student, which are done, and how many are left
// (S1-1 to S1-4, S1-7).
import { CONCENTRATION_GROUPS, REQUIREMENTS, SUPPORTED_MAJOR } from "@/data/program";
import { termsLeft } from "./terms";
import type { Requirement, RequirementGroup, StudentProfile, TakenRequirements } from "./types";

/** The most courses a term before the "check your graduation date" warning (S1-7). */
export const MAX_COURSES_PER_TERM = 6;

/** Headings for the checklist, in the order the groups appear. */
export const GROUP_HEADINGS: Record<RequirementGroup, string> = {
  "university core": "University core",
  "business core": "Business core",
  finance: "Finance concentration",
  "business analytics": "Business Analytics concentration",
};

/**
 * Every requirement for the student's program: university core + business core +
 * each chosen concentration that has data (S1-1). Empty for a program without data.
 */
export function requirementsFor(profile: StudentProfile): Requirement[] {
  if (profile.major !== SUPPORTED_MAJOR) return [];
  const groups = new Set<RequirementGroup>(["university core", "business core"]);
  for (const c of profile.concentrations) {
    const group = CONCENTRATION_GROUPS[c];
    if (group) groups.add(group);
  }
  return REQUIREMENTS.filter((r) => groups.has(r.group));
}

/** What gets saved when one option of a choose-one requirement is checked, e.g. "business-math:MATH 148". */
export function optionId(requirement: Requirement, courseCode: string): string {
  return `${requirement.id}:${courseCode}`;
}

/**
 * True when the requirement is taken. A course or core category is done when its own box
 * is checked (S1-4); a choose-one is done when any one of its courses is checked (S1-3).
 */
export function isDone(requirement: Requirement, taken: TakenRequirements): boolean {
  if (requirement.type === "chooseOne") {
    return requirement.courseCodes.some((code) => taken.includes(optionId(requirement, code)));
  }
  return taken.includes(requirement.id);
}

/** The requirements not yet taken ("Still needed"). */
export function stillNeeded(requirements: Requirement[], taken: TakenRequirements): Requirement[] {
  return requirements.filter((r) => !isDone(r, taken));
}

/** "14 requirements left over 3 terms" (S1-2). */
export function leftText(left: number, terms: number): string {
  return `${left} requirement${left === 1 ? "" : "s"} left over ${terms} term${terms === 1 ? "" : "s"}`;
}

/** True when the requirements left need more than 6 courses a term (S1-7). Each requirement is one course. */
export function tooManyPerTerm(left: number, terms: number): boolean {
  return terms > 0 && left / terms > MAX_COURSES_PER_TERM;
}

/** Everything the checklist header needs, for one student. */
export function progressFor(profile: StudentProfile, taken: TakenRequirements) {
  const requirements = requirementsFor(profile);
  const left = stillNeeded(requirements, taken).length;
  const terms = profile.graduationTerm ? termsLeft(profile.graduationTerm) : 0;
  return { requirements, left, terms, text: leftText(left, terms), tooMany: tooManyPerTerm(left, terms) };
}
