// Builds every schedule that fits (S3-6, FR-4): one section of each picked course,
// no two sections overlapping, and no section breaking a hard limit.
// It tries combinations one course at a time and drops a combination as soon as
// two classes overlap, which is fast enough for a term of about 5 courses (NFR-2).
//
// One exception (spec "Decisions already made"): a course with only one section is kept even if
// that section breaks a hard limit. The schedule records it as an "Only section offered" exception,
// and each exception counts as a miss when ranking.
import { sectionsFor } from "@/data/sections";
import { END_OF_DAY, START_OF_DAY, sectionHitsLimit } from "./limits";
import { blocksOverlap, dayLetters, daysText, toMinutes } from "./time";
import type { MissedPreference, OnlySectionException, Schedule, Section, TimeLimit } from "./types";

export const hardLimits = (limits: TimeLimit[]) => limits.filter((l) => l.kind === "hard");
export const softLimits = (limits: TimeLimit[]) => limits.filter((l) => l.kind === "soft");

/** True when the section is its course's only section. */
export const isOnlySection = (section: Section) => sectionsFor(section.courseCode).length === 1;

/**
 * The course's sections that break none of the hard limits.
 * A course's only section is always allowed ("Only section offered").
 */
export function allowedSections(courseCode: string, limits: TimeLimit[]): Section[] {
  const sections = sectionsFor(courseCode);
  if (sections.length === 1) return sections;
  const hard = hardLimits(limits);
  return sections.filter((s) => !hard.some((l) => sectionHitsLimit(s, l)));
}

/** Each hard limit broken by a course's only section, paired with that section. */
export function onlySectionExceptions(sections: Section[], limits: TimeLimit[]): OnlySectionException[] {
  return sections
    .filter(isOnlySection)
    .flatMap((section) => hardLimits(limits).filter((l) => sectionHitsLimit(section, l)).map((limit) => ({ section, limit })));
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

/** The soft preferences a set of sections misses, and which sections cause each miss. */
export function missedPreferences(sections: Section[], limits: TimeLimit[]): MissedPreference[] {
  return softLimits(limits)
    .map((limit) => ({ limit, sections: sections.filter((s) => sectionHitsLimit(s, limit)) }))
    .filter((m) => m.sections.length > 0);
}

/** Minutes since midnight when the schedule's last class of the week ends. */
export function latestEnd(sections: Section[]): number {
  return Math.max(...sections.map((s) => toMinutes(s.endTime)));
}

/** Turns sections into a Schedule with its preference results. */
export function toSchedule(sections: Section[], limits: TimeLimit[]): Schedule {
  const missed = missedPreferences(sections, limits);
  return {
    sections,
    preferencesMet: softLimits(limits).length - missed.length,
    missedPreferences: missed,
    onlySectionExceptions: onlySectionExceptions(sections, limits),
  };
}

/** How many things a schedule misses when ranking: soft preferences plus "Only section offered" exceptions. */
const misses = (s: Schedule) => s.missedPreferences.length + s.onlySectionExceptions.length;

/**
 * Best first (S3-7, FR-5): fewest misses first, which is the same as most soft preferences met.
 * Ties go to the schedule whose last class of the week ends earlier.
 */
export function rankSchedules(schedules: Schedule[]): Schedule[] {
  return [...schedules].sort((a, b) => misses(a) - misses(b) || latestEnd(a.sections) - latestEnd(b.sections));
}

/** Builds and ranks in one step: what the results screen shows. */
export function buildRankedSchedules(courseCodes: string[], limits: TimeLimit[]): Schedule[] {
  return rankSchedules(buildSchedules(courseCodes, limits).map((sections) => toSchedule(sections, limits)));
}

/** What the student sees when no schedule fits (S3-8): which course and limit, or which courses, conflict. */
export interface NoFitReason {
  text: string;
  courses: string[];
  limits: TimeLimit[];
}

const quoted = (limits: TimeLimit[]) => limits.map((l) => `“${l.label}”`).join(" or ");

/** Why buildSchedules found nothing. Returns null when at least one schedule fits. */
export function explainNoFit(courseCodes: string[], limits: TimeLimit[]): NoFitReason | null {
  if (courseCodes.length === 0 || buildSchedules(courseCodes, limits).length > 0) return null;

  // 1. A course with no sections at all (step 4 normally stops this before building).
  for (const code of courseCodes) {
    if (sectionsFor(code).length === 0) return { text: `${code} isn't offered next term.`, courses: [code], limits: [] };
  }

  // 2. A course whose every section breaks a hard limit (only possible with two or more sections).
  for (const code of courseCodes) {
    if (allowedSections(code, limits).length === 0) {
      const sections = sectionsFor(code);
      const blocking = hardLimits(limits).filter((l) => sections.some((s) => sectionHitsLimit(s, l)));
      return { text: `Every ${code} section breaks ${quoted(blocking)}.`, courses: [code], limits: blocking };
    }
  }

  // 3. Two courses whose allowed sections always overlap.
  for (let i = 0; i < courseCodes.length; i++) {
    for (let j = i + 1; j < courseCodes.length; j++) {
      const [a, b] = [courseCodes[i], courseCodes[j]];
      if (buildSchedules([a, b], limits).length === 0) {
        return {
          text: `Every ${a} section you can take overlaps every ${b} section you can take.`,
          courses: [a, b],
          limits: [],
        };
      }
    }
  }

  // 4. Only three or more courses together clash.
  return {
    text: "The sections left after your hard limits always overlap somewhere. Try removing a course or a limit.",
    courses: [],
    limits: [],
  };
}

/**
 * "Misses “Prefer to finish by 5:30 PM”: BMIS 445-01 runs until 8:30 PM on Wed" (S3-7).
 * The wording follows the shape of the preference.
 */
export function describeMiss(miss: MissedPreference): string {
  const { limit } = miss;
  const parts = miss.sections.map((s) => {
    const shared = dayLetters(s.days).filter((d) => dayLetters(limit.days).includes(d)).join("");
    const on = `on ${daysText(shared)}`;
    const name = `${s.courseCode}-${s.sectionId}`;
    if (limit.startTime === START_OF_DAY && limit.endTime === END_OF_DAY) return `${name} meets ${on}`;
    if (limit.endTime === END_OF_DAY) return `${name} runs until ${s.endTime} ${on}`;
    if (limit.startTime === START_OF_DAY) return `${name} starts at ${s.startTime} ${on}`;
    return `${name} meets ${s.startTime}–${s.endTime} ${on}`;
  });
  return `Misses “${limit.label}”: ${parts.join("; ")}`;
}

/** "* Only section offered: BFIN 324-01 breaks “No classes before 9:00 AM”" */
export function describeException(e: OnlySectionException): string {
  return `* Only section offered: ${e.section.courseCode}-${e.section.sectionId} breaks “${e.limit.label}”`;
}
