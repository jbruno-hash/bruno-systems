// Hard limits ("Never") and soft preferences ("Prefer"), stored as time blocks (S2-1 to S2-3).
// "No classes before 9:00 AM" is the block 12:00 AM–9:00 AM; "Prefer to finish by 5:30 PM" is 5:30 PM–11:59 PM.
import { blocksOverlap, daysText, formatTime, toMinutes } from "./time";
import type { Days, LimitKind, Section, TimeLimit, TimeText } from "./types";

export const START_OF_DAY: TimeText = "12:00 AM";
export const END_OF_DAY: TimeText = "11:59 PM";

/** S2-3. Returns the message, or null when the range is fine. */
export function rangeProblem(startTime: TimeText, endTime: TimeText): string | null {
  return toMinutes(endTime) <= toMinutes(startTime) ? "End time must be after start time." : null;
}

/** A browser time box gives "09:00" or "17:30"; the app writes "9:00 AM" or "5:30 PM". */
export function fromTimeInput(value: string): TimeText | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  return match ? formatTime(Number(match[1]) * 60 + Number(match[2])) : null;
}

export function toTimeInput(time: TimeText): string {
  const minutes = toMinutes(time);
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** A readable label, e.g. "No classes before 9:00 AM", "Prefer to finish by 5:30 PM on Mon, Wed". */
export function makeLabel(kind: LimitKind, days: Days, startTime: TimeText, endTime: TimeText): string {
  const fromStart = startTime === START_OF_DAY;
  const toEnd = endTime === END_OF_DAY;
  let text: string;
  if (fromStart && toEnd) {
    text = kind === "hard" ? "No classes" : "Prefer no classes"; // the whole day
  } else if (kind === "hard") {
    text = fromStart ? `No classes before ${endTime}` : toEnd ? `No classes after ${startTime}` : `No classes ${startTime}–${endTime}`;
  } else {
    text = toEnd
      ? `Prefer to finish by ${startTime}`
      : fromStart
        ? `Prefer to start after ${endTime}`
        : `Prefer free ${startTime}–${endTime}`;
  }
  return days === "MTWRF" ? text : `${text} on ${daysText(days)}`;
}

/** A new limit with its label. The id is built from its contents, so the same limit always has the same id. */
export function makeLimit(kind: LimitKind, days: Days, startTime: TimeText, endTime: TimeText): TimeLimit {
  return { id: `${kind}:${days}:${startTime}-${endTime}`, kind, days, startTime, endTime, label: makeLabel(kind, days, startTime, endTime) };
}

/** Adds a limit after checking it. Returns the new list, or the message to show. */
export function addLimit(limits: TimeLimit[], limit: TimeLimit): { limits: TimeLimit[] } | { error: string } {
  const problem = rangeProblem(limit.startTime, limit.endTime);
  if (problem) return { error: problem };
  if (limits.some((l) => l.id === limit.id)) return { error: "That limit is already saved." };
  return { limits: [...limits, limit] };
}

/**
 * True when any meeting of the section falls in the limit's time on one of its days.
 * A section with no set time (online, internship) never breaks a limit.
 */
export function sectionHitsLimit(section: Section, limit: TimeLimit): boolean {
  return section.meetings.some((m) => blocksOverlap(m, limit));
}

/** One-click examples from the user stories. */
export const PRESETS: TimeLimit[] = [
  makeLimit("hard", "MTWRF", START_OF_DAY, "9:00 AM"),
  makeLimit("soft", "MTWRF", "5:30 PM", END_OF_DAY),
];
