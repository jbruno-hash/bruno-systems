// Builds every schedule that fits (S3-6, FR-4): one section of each picked course,
// no two sections overlapping, and no section breaking a hard limit.
// It tries combinations one course at a time and drops a combination as soon as
// two classes overlap, which is fast enough for a term of about 5 courses (NFR-2).
//
// Until Task 28, hard limits are strict: a course whose only section breaks one has no schedule.
import { sectionsFor } from "@/data/sections";
import { sectionHitsLimit } from "./limits";
import { blocksOverlap } from "./time";
import type { Section, TimeLimit } from "./types";

export const hardLimits = (limits: TimeLimit[]) => limits.filter((l) => l.kind === "hard");
export const softLimits = (limits: TimeLimit[]) => limits.filter((l) => l.kind === "soft");

/** The course's sections that break none of the hard limits. */
export function allowedSections(courseCode: string, limits: TimeLimit[]): Section[] {
  const hard = hardLimits(limits);
  return sectionsFor(courseCode).filter((s) => !hard.some((l) => sectionHitsLimit(s, l)));
}

/** Every combination of sections that fits. Each one lists sections in the order the courses were picked. */
export function buildSchedules(courseCodes: string[], limits: TimeLimit[]): Section[][] {
  if (courseCodes.length === 0) return [];
  let partial: Section[][] = [[]];
  for (const code of courseCodes) {
    const next: Section[][] = [];
    for (const sections of partial) {
      for (const candidate of allowedSections(code, limits)) {
        if (sections.every((s) => !blocksOverlap(s, candidate))) next.push([...sections, candidate]);
      }
    }
    partial = next;
    if (partial.length === 0) break;
  }
  return partial;
}
