// Helpers for class times and days. Every time becomes "minutes since midnight"
// (8:00 AM = 480, 12:05 PM = 725) so times can be compared with < and >.
import type { DayLetter, Days, Section, TimeText } from "./types";

const TIME_PATTERN = /^(\d{1,2}):(\d{2}) (AM|PM)$/;

/** "10:50 AM" -> 650. 12:00 AM is midnight (0) and 12:00 PM is noon (720). Throws on a badly written time. */
export function toMinutes(time: TimeText | string): number {
  const match = TIME_PATTERN.exec(time.trim());
  if (!match) throw new Error(`"${time}" isn't a time like "8:00 AM"`);
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 1 || hour > 12 || minute > 59) throw new Error(`"${time}" isn't a real time`);
  const hour24 = (hour % 12) + (match[3] === "PM" ? 12 : 0);
  return hour24 * 60 + minute;
}

/** 650 -> "10:50 AM". The opposite of toMinutes. */
export function formatTime(minutes: number): TimeText {
  const hour24 = Math.floor(minutes / 60);
  const minute = minutes % 60;
  const amPm = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 || 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${amPm}` as TimeText;
}

/** Monday to Friday: the days time limits use and the calendar always shows. */
export const ALL_DAYS: DayLetter[] = ["M", "T", "W", "R", "F"];
/** Every day a class can meet. A few real sections meet on Saturday (S) or Sunday (U). */
export const WEEK_DAYS: DayLetter[] = ["M", "T", "W", "R", "F", "S", "U"];

export const DAY_NAMES: Record<DayLetter, string> = { M: "Mon", T: "Tue", W: "Wed", R: "Thu", F: "Fri", S: "Sat", U: "Sun" };

/** "MWF" -> ["M", "W", "F"]. Throws on a letter that isn't a day. */
export function dayLetters(days: Days): DayLetter[] {
  return [...days].map((letter) => {
    if (!WEEK_DAYS.includes(letter as DayLetter)) throw new Error(`"${letter}" in "${days}" isn't a day letter`);
    return letter as DayLetter;
  });
}

/** "TR" -> "Tue, Thu". "MTWRF" -> "Mon–Fri". */
export function daysText(days: Days): string {
  if (days === "MTWRF") return "Mon–Fri";
  return dayLetters(days)
    .map((d) => DAY_NAMES[d])
    .join(", ");
}

/** True when the two day lists have at least one day in common, e.g. "MWF" and "W". */
export function sharesDay(a: Days, b: Days): boolean {
  const bDays = dayLetters(b);
  return dayLetters(a).some((d) => bDays.includes(d));
}

/** True when two time ranges overlap. Ranges that only touch (one ends at 2:30, the next starts at 2:30) don't overlap. */
export function rangesOverlap(
  aStart: TimeText | string,
  aEnd: TimeText | string,
  bStart: TimeText | string,
  bEnd: TimeText | string,
): boolean {
  return toMinutes(aStart) < toMinutes(bEnd) && toMinutes(bStart) < toMinutes(aEnd);
}

/** Anything with days and a start and end time: a section or a time limit. */
export interface TimeBlock {
  days: Days;
  startTime: TimeText;
  endTime: TimeText;
}

/** True when two blocks meet on a shared day at overlapping times. Works for section vs section and section vs limit. */
export function blocksOverlap(a: TimeBlock, b: TimeBlock): boolean {
  return sharesDay(a.days, b.days) && rangesOverlap(a.startTime, a.endTime, b.startTime, b.endTime);
}

/**
 * True when two sections meet at the same time on a shared day. Every meeting of each section is
 * checked; a section with no meetings (online, internship) never overlaps anything.
 */
export function sectionsOverlap(a: Section, b: Section): boolean {
  return a.meetings.some((m) => b.meetings.some((n) => blocksOverlap(m, n)));
}

/** "MWF 9:05–9:55 AM" for each meeting, joined with "; ". "No set time" when there are none. */
export function meetingsText(section: Section): string {
  if (section.meetings.length === 0) return "No set time";
  return section.meetings
    .map((m) => `${daysText(m.days)} ${m.startTime.replace(/ (AM|PM)$/, "")}–${m.endTime}`)
    .join("; ");
}
