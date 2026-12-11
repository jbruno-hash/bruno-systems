// Checks a section swap before it is kept (S3-10, S3-11).
// Swaps are always allowed (spec "Decisions already made"), but the student is told when the new
// section overlaps another class or breaks one of their hard limits or soft preferences.
import { sectionHitsLimit } from "./limits";
import { blocksOverlap, dayLetters, daysText, sectionsOverlap } from "./time";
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
    overlaps: others.filter((s) => sectionsOverlap(s, next)),
    contradicts: limits.filter((l) => sectionHitsLimit(next, l)),
  };
}

/** Sections in the schedule that overlap at least one other section (shown side by side on the calendar). */
export function overlappingSections(sections: Section[]): Section[] {
  return sections.filter((a) => sections.some((b) => b !== a && sectionsOverlap(a, b)));
}

export interface SwapAlert {
  title: string;
  details: string[];
}

const name = (s: Section) => `${s.courseCode}-${s.sectionId}`;

/** The days on which two sections actually clash, in week order, e.g. "MW". */
function sharedDays(a: Section, b: Section): string {
  const days = new Set<string>();
  for (const m of a.meetings) {
    for (const n of b.meetings) {
      if (blocksOverlap(m, n)) for (const d of dayLetters(m.days)) if (dayLetters(n.days).includes(d)) days.add(d);
    }
  }
  return "MTWRFSU".split("").filter((d) => days.has(d)).join("");
}

/** The alerts to show for a swap, overlap first, in the spec's exact wording. Empty when the swap is clean. */
export function swapAlerts(next: Section, check: SwapCheck): SwapAlert[] {
  const alerts: SwapAlert[] = [];
  if (check.overlaps.length > 0) {
    alerts.push({
      title: "This overlaps with another section",
      details: check.overlaps.map((o) => `${name(next)} overlaps ${name(o)} on ${daysText(sharedDays(next, o))}.`),
    });
  }
  if (check.contradicts.length > 0) {
    alerts.push({
      title: "This contradicts a preference/limit",
      details: check.contradicts.map(
        (l) => `${name(next)} breaks your ${l.kind === "hard" ? "limit" : "preference"} “${l.label}”.`,
      ),
    });
  }
  return alerts;
}
