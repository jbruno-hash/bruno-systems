// Picking next term's courses and the running credit total (S3-1 to S3-5).
import { findCourse, sectionsFor } from "@/data/sections";
import { requirementsFor, stillNeeded } from "./requirements";
import type { NextTermPlan, Requirement, StudentProfile, TakenRequirements } from "./types";

/** Credits for a course: from the sample sections when known, otherwise 3 (every requirement is 3 credits). */
export function creditsFor(code: string): number {
  return findCourse(code)?.credits ?? 3;
}

export function totalCredits(codes: string[]): number {
  return codes.reduce((sum, code) => sum + creditsFor(code), 0);
}

/** "12 of 15 credits" (S3-2). */
export function creditText(total: number, target: number): string {
  return `${total} of ${target} credits`;
}

/** One row in the "Still needed" list on step 4. */
export type PickRow =
  | { kind: "course"; code: string; requirement?: Requirement } // no requirement = added by hand
  | { kind: "chooseOne"; requirement: Requirement }
  | { kind: "category"; requirement: Requirement }; // can't be scheduled in v1

/** The still-needed requirements as pickable rows, plus any courses added by hand (S3-1). */
export function pickRows(profile: StudentProfile, taken: TakenRequirements, manualCourses: string[]): PickRow[] {
  const rows: PickRow[] = stillNeeded(requirementsFor(profile), taken).map((r) =>
    r.type === "course" ? { kind: "course", code: r.courseCodes[0], requirement: r } : { kind: r.type, requirement: r },
  );
  const listed = new Set(rows.flatMap((r) => (r.kind === "course" ? [r.code] : r.requirement.courseCodes)));
  for (const code of manualCourses) if (!listed.has(code)) rows.push({ kind: "course", code });
  return rows;
}

/**
 * Picks or unpicks a course. Picking one course of a choose-one unpicks the others,
 * since only one of them is needed.
 */
export function setPicked(plan: NextTermPlan, code: string, on: boolean, chooseOneOf?: Requirement): NextTermPlan {
  const siblings = chooseOneOf ? chooseOneOf.courseCodes : [code];
  const rest = plan.pickedCourseCodes.filter((c) => !siblings.includes(c) && c !== code);
  return { ...plan, pickedCourseCodes: on ? [...rest, code] : rest };
}

/** Picked courses with no Spring 2027 sections (S3-5). */
/** Next term's picks without one course ("Remove it", or × in the list). */
export function removePickFrom(plan: NextTermPlan, code: string): NextTermPlan {
  return setPicked(plan, code, false);
}

export function notOffered(codes: string[]): string[] {
  return codes.filter((code) => sectionsFor(code).length === 0);
}
