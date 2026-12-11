// Picking next term's courses and the running credit total (S3-1 to S3-5).
// The "Still needed" list comes from the requirement groups still open (requirements.ts), plus any
// course the student added from the course search.
import { findCourse, sectionsFor } from "@/data/catalog";
import { type PrereqCheck, checkPrereqs } from "./prerequisites";
import { candidateCourses, coursesLeft, courseCredits, evaluate, isOpen, programTitle, ruleText } from "./requirements";
import type { NextTermPlan, StudentProfile, TakenCourses } from "./types";

/** Credits for a course next term: its first section's credits when offered, else the catalog's. */
export function creditsFor(code: string, florence = false): number {
  const section = sectionsFor(code, florence)[0];
  return section ? section.credits : courseCredits(code);
}

export function totalCredits(codes: string[], florence = false): number {
  return codes.reduce((sum, code) => sum + creditsFor(code, florence), 0);
}

/** "12 of 15 credits" (S3-2). */
export function creditText(total: number, target: number): string {
  return `${total} of ${target} credits`;
}

/** One block in the "Still needed" list: an open requirement group, or the courses added by hand. */
export interface PickGroup {
  key: string;
  /** e.g. "Finance concentration · Finance elective" */
  title: string;
  /** e.g. "Choose 1 of · 1 left" */
  rule: string;
  /** Course codes to pick from. A course is listed once, under the first group that needs it. */
  codes: string[];
  /** Picking one of these unpicks the others, because only one more is needed. */
  pickOne: boolean;
  /** True for the "Added by you" block (courses from the course search). */
  addedByStudent?: boolean;
}

export const ADDED_GROUP_KEY = "added";

/**
 * The still-needed courses, grouped by requirement, plus the courses added by hand (S3-1).
 * A course that counts for two groups (BMIS 301 for MIS and Business Analytics) is listed once.
 */
export function pickGroups(profile: StudentProfile, taken: TakenCourses, manualCourses: string[], florence = false): PickGroup[] {
  const listed = new Set<string>();
  const groups: PickGroup[] = [];
  for (const program of evaluate(profile, taken)) {
    for (const g of program.groups) {
      if (!isOpen(g)) continue;
      const codes = candidateCourses(g, taken, florence).filter((c) => !listed.has(c));
      codes.forEach((c) => listed.add(c));
      if (codes.length === 0) continue;
      const left = coursesLeft(g);
      groups.push({
        key: `${g.group.programId}/${g.group.groupId}`,
        title: `${programTitle(program.program)} · ${g.group.label}`,
        rule: `${ruleText(g.group)} · ${left} left`,
        codes,
        pickOne: g.group.rule !== "ALL" && left === 1 && g.unit === "courses",
      });
    }
  }
  const added = manualCourses.filter((c) => !listed.has(c));
  if (added.length > 0) {
    groups.push({ key: ADDED_GROUP_KEY, title: "Added by you", rule: "", codes: added, pickOne: false, addedByStudent: true });
  }
  return groups;
}

/** Every course code in the "Still needed" list, each once. */
export function neededCourseCodes(profile: StudentProfile, taken: TakenCourses, florence = false): string[] {
  return pickGroups(profile, taken, [], florence).flatMap((g) => g.codes);
}

/**
 * Picks or unpicks a course. In a group where only one more course is needed, picking one
 * unpicks the others.
 */
export function setPicked(plan: NextTermPlan, code: string, on: boolean, pickOneOf?: string[]): NextTermPlan {
  const siblings = pickOneOf ?? [code];
  const rest = plan.pickedCourseCodes.filter((c) => !siblings.includes(c) && c !== code);
  return { ...plan, pickedCourseCodes: on ? [...rest, code] : rest };
}

/** Next term's picks without one course ("Remove it", or × in the list). */
export function removePickFrom(plan: NextTermPlan, code: string): NextTermPlan {
  return setPicked(plan, code, false);
}

/** Picked courses with no Spring 2027 sections (S3-5), for the campus the student is on. */
export function notOffered(codes: string[], florence = false): string[] {
  return codes.filter((code) => sectionsFor(code, florence).length === 0);
}

/** The label for a course with no sections next term. */
export const NOT_OFFERED_TEXT = "Not offered Spring 2027";

export interface PickStatus {
  offered: boolean;
  prereqs: PrereqCheck;
  /** False when the prerequisites look unmet: the course can't be scheduled yet. */
  canPick: boolean;
}

/**
 * Whether a course can be picked: its prerequisites must look met (from the courses taken, or
 * picked this term when the catalog says "may be taken concurrently"). Unknown prerequisites
 * ("See Zagweb") only warn.
 */
export function pickStatus(code: string, taken: TakenCourses, picked: string[], florence = false): PickStatus {
  const prereqs = checkPrereqs(code, taken, picked);
  return { offered: sectionsFor(code, florence).length > 0, prereqs, canPick: prereqs.state !== "missing" };
}

/** "BFIN 322 · Intermediate Finance" */
export function nameOf(code: string): string {
  const course = findCourse(code);
  return course ? `${code} · ${course.title}` : code;
}
