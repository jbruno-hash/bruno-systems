// Builds every schedule that fits (S3-6, FR-4): one section of each picked course,
// no two sections overlapping, and no section breaking a hard limit.
// A section can meet at more than one time (same CRN); all of its meetings must fit.
// A section with no set time (online, internship) never conflicts with anything.
//
// It tries combinations one course at a time and drops a combination as soon as two classes
// overlap. Real courses can have 20+ sections, so two things keep it fast (NFR-2):
// - Sections of one course that meet at exactly the same times are tried once (the first one);
//   the student can swap in a same-time section, e.g. another instructor, from the Sections panel.
// - It stops after MAX_SCHEDULES schedules.
//
// One exception (spec "Decisions already made"): a course with only one section is kept even if
// that section breaks a hard limit. The schedule records it as an "Only section offered" exception,
// and each exception counts as a miss when ranking.
import { sectionName, sectionsFor } from "@/data/catalog";
import { END_OF_DAY, START_OF_DAY, sectionHitsLimit } from "./limits";
import { dayLetters, daysText, sectionsOverlap, toMinutes } from "./time";
import type { MissedPreference, OnlySectionException, Schedule, Section, TimeLimit } from "./types";

/** The most schedules built for one set of courses. */
export const MAX_SCHEDULES = 2000;

export const hardLimits = (limits: TimeLimit[]) => limits.filter((l) => l.kind === "hard");
export const softLimits = (limits: TimeLimit[]) => limits.filter((l) => l.kind === "soft");

/** True when the section is its course's only section. */
export const isOnlySection = (section: Section, florence = false) => sectionsFor(section.courseCode, florence).length === 1;

/**
 * The course's sections that break none of the hard limits.
 * A course's only section is always allowed ("Only section offered").
 */
export function allowedSections(courseCode: string, limits: TimeLimit[], florence = false): Section[] {
  const sections = sectionsFor(courseCode, florence);
  if (sections.length === 1) return sections;
  const hard = hardLimits(limits);
  return sections.filter((s) => !hard.some((l) => sectionHitsLimit(s, l)));
}

/** Each hard limit broken by a course's only section, paired with that section. */
export function onlySectionExceptions(sections: Section[], limits: TimeLimit[], florence = false): OnlySectionException[] {
  return sections
    .filter((s) => isOnlySection(s, florence))
    .flatMap((section) => hardLimits(limits).filter((l) => sectionHitsLimit(section, l)).map((limit) => ({ section, limit })));
}

/** The meeting times of a section as text, so same-time sections can be spotted. */
const timesKey = (s: Section) => JSON.stringify(s.meetings.map((m) => [m.days, m.startTime, m.endTime]));

/** One section per distinct set of meeting times, keeping the first (lowest section number). */
function oneSectionPerTime(sections: Section[]): Section[] {
  const seen = new Set<string>();
  return sections.filter((s) => {
    const key = timesKey(s);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Every combination of sections that fits, up to MAX_SCHEDULES. Each one lists sections in the
 * order the courses were picked. Works depth first (one schedule at a time), so it can stop early.
 */
export function buildSchedules(courseCodes: string[], limits: TimeLimit[], florence = false): Section[][] {
  if (courseCodes.length === 0) return [];
  const options = courseCodes.map((code) => oneSectionPerTime(allowedSections(code, limits, florence)));
  const found: Section[][] = [];
  const chosen: Section[] = [];

  const pick = (i: number) => {
    if (found.length >= MAX_SCHEDULES) return;
    if (i === options.length) {
      found.push([...chosen]);
      return;
    }
    for (const candidate of options[i]) {
      if (chosen.some((s) => sectionsOverlap(s, candidate))) continue;
      chosen.push(candidate);
      pick(i + 1);
      chosen.pop();
    }
  };
  pick(0);
  return found;
}

/** The soft preferences a set of sections misses, and which sections cause each miss. */
export function missedPreferences(sections: Section[], limits: TimeLimit[]): MissedPreference[] {
  return softLimits(limits)
    .map((limit) => ({ limit, sections: sections.filter((s) => sectionHitsLimit(s, limit)) }))
    .filter((m) => m.sections.length > 0);
}

/** Minutes since midnight when the schedule's last class of the week ends. 0 when nothing has a set time. */
export function latestEnd(sections: Section[]): number {
  return Math.max(0, ...sections.flatMap((s) => s.meetings.map((m) => toMinutes(m.endTime))));
}

/** Turns sections into a Schedule with its preference results. */
export function toSchedule(sections: Section[], limits: TimeLimit[], florence = false): Schedule {
  const missed = missedPreferences(sections, limits);
  return {
    sections,
    preferencesMet: softLimits(limits).length - missed.length,
    missedPreferences: missed,
    onlySectionExceptions: onlySectionExceptions(sections, limits, florence),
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
export function buildRankedSchedules(courseCodes: string[], limits: TimeLimit[], florence = false): Schedule[] {
  return rankSchedules(buildSchedules(courseCodes, limits, florence).map((sections) => toSchedule(sections, limits, florence)));
}

/** What the student sees when no schedule fits (S3-8): which course and limit, or which courses, conflict. */
export interface NoFitReason {
  text: string;
  courses: string[];
  limits: TimeLimit[];
}

const quoted = (limits: TimeLimit[]) => limits.map((l) => `“${l.label}”`).join(" or ");

/** Why buildSchedules found nothing. Returns null when at least one schedule fits. */
export function explainNoFit(courseCodes: string[], limits: TimeLimit[], florence = false): NoFitReason | null {
  if (courseCodes.length === 0 || buildSchedules(courseCodes, limits, florence).length > 0) return null;

  // 1. A course with no sections at all (step 4 normally stops this before building).
  for (const code of courseCodes) {
    if (sectionsFor(code, florence).length === 0) return { text: `${code} isn't offered next term.`, courses: [code], limits: [] };
  }

  // 2. A course whose every section breaks a hard limit (only possible with two or more sections).
  for (const code of courseCodes) {
    if (allowedSections(code, limits, florence).length === 0) {
      const sections = sectionsFor(code, florence);
      const blocking = hardLimits(limits).filter((l) => sections.some((s) => sectionHitsLimit(s, l)));
      return { text: `Every ${code} section breaks ${quoted(blocking)}.`, courses: [code], limits: blocking };
    }
  }

  // 3. Two courses whose allowed sections always overlap.
  for (let i = 0; i < courseCodes.length; i++) {
    for (let j = i + 1; j < courseCodes.length; j++) {
      const [a, b] = [courseCodes[i], courseCodes[j]];
      if (buildSchedules([a, b], limits, florence).length === 0) {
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
  // One part per meeting that misses it (a two-meeting section can miss it twice).
  const parts = miss.sections.flatMap((s) =>
    s.meetings
      .filter((m) => sectionHitsLimit({ ...s, meetings: [m] }, limit))
      .map((m) => {
        const shared = dayLetters(m.days).filter((d) => dayLetters(limit.days).includes(d)).join("");
        const on = `on ${daysText(shared)}`;
        const name = sectionName(s);
        if (limit.startTime === START_OF_DAY && limit.endTime === END_OF_DAY) return `${name} meets ${on}`;
        if (limit.endTime === END_OF_DAY) return `${name} runs until ${m.endTime} ${on}`;
        if (limit.startTime === START_OF_DAY) return `${name} starts at ${m.startTime} ${on}`;
        return `${name} meets ${m.startTime}–${m.endTime} ${on}`;
      }),
  );
  return `Misses “${limit.label}”: ${parts.join("; ")}`;
}

/** "* Only section offered: BFIN 324-01 breaks “No classes before 9:00 AM”" */
export function describeException(e: OnlySectionException): string {
  return `* Only section offered: ${e.section.courseCode}-${e.section.sectionId} breaks “${e.limit.label}”`;
}
