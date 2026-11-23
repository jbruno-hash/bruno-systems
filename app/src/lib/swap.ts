// Checks a section swap before it is kept (S3-10, S3-11).
// Swaps are always allowed (spec "Decisions already made"), but the student is told when the new
// section overlaps another class or breaks one of their hard limits or soft preferences.
import { sectionHitsLimit } from "./limits";
import { blocksOverlap } from "./time";
import type { Section, TimeLimit } from "./types";

export interface SwapCheck {
  /** The schedule with the new section in place of the old one. */
  sections: Section[];
  /** Other classes in the schedule that the new section overlaps. */
  overlaps: Section[];
  /** Hard limits and soft preferences the new section breaks. */
  contradicts: TimeLimit[];
}

/** Puts `next` in place of its course's section in `sections`, and reports any problems. */
export function checkSwap(sections: Section[], next: Section, limits: TimeLimit[]): SwapCheck {
  const others = sections.filter((s) => s.courseCode !== next.courseCode);
  return {
    sections: sections.map((s) => (s.courseCode === next.courseCode ? next : s)),
    overlaps: others.filter((s) => blocksOverlap(s, next)),
    contradicts: limits.filter((l) => sectionHitsLimit(next, l)),
  };
}

/** Sections in the schedule that overlap at least one other section (shown side by side on the calendar). */
export function overlappingSections(sections: Section[]): Section[] {
  return sections.filter((a) => sections.some((b) => b !== a && blocksOverlap(a, b)));
}
