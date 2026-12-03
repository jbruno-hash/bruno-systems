// Public holidays from the Nager.Date API, fetched by the app's own server route
// (src/app/api/holidays/route.ts) and shown on the results screen for the term being planned.

/** All the app keeps about a holiday. */
export interface Holiday {
  date: string; // "2027-01-18"
  name: string; // "Martin Luther King, Jr. Day"
}

/** The three ways getting holidays can fail, each with its own message for the student. */
export type HolidayFailure = "down" | "slow" | "unexpected";

/** Give up on the holiday API after this long. */
export const HOLIDAY_TIMEOUT_MS = 5000;

export const HOLIDAY_FAILURE_MESSAGES: Record<HolidayFailure, string> = {
  down: "The holiday service is down right now, so holidays can't be shown. Your schedules aren't affected.",
  slow: "The holiday service took more than 5 seconds to answer, so holidays can't be shown right now. Try again in a minute.",
  unexpected: "The holiday service sent back something unexpected, so holidays can't be shown right now.",
};

/** Shown when the browser can't reach the app's own server at all. */
export const SERVER_UNREACHABLE_MESSAGE = "Couldn't reach the app's server to check for holidays. Check your internet connection and try again.";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/**
 * Keeps only the date and name of each holiday. Returns null when the reply isn't a list of
 * holidays with a "YYYY-MM-DD" date and a name, so the caller can report "something unexpected".
 * The API lists some holidays once per group of states (e.g. Good Friday twice); with only the
 * date and name kept those copies are identical, so each one is kept once.
 */
export function parseHolidays(json: unknown): Holiday[] | null {
  if (!Array.isArray(json)) return null;
  const holidays: Holiday[] = [];
  const seen = new Set<string>();
  for (const item of json) {
    if (!isObject(item)) return null;
    const { date, name } = item;
    if (typeof date !== "string" || !DATE_PATTERN.test(date) || typeof name !== "string" || name.trim() === "") return null;
    const key = `${date} ${name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    holidays.push({ date, name });
  }
  return holidays;
}

/** A failed fetch: timed out ("slow") or couldn't connect ("down"). */
export function classifyFetchError(error: unknown): HolidayFailure {
  const name = isObject(error) ? error.name : undefined;
  return name === "TimeoutError" || name === "AbortError" ? "slow" : "down";
}

/** Holidays from start to end, both days included. Dates are "YYYY-MM-DD", so text comparison works. */
export function holidaysBetween(holidays: Holiday[], start: string, end: string): Holiday[] {
  return holidays.filter((h) => h.date >= start && h.date <= end).sort((a, b) => a.date.localeCompare(b.date));
}

/** "2027-01-18" -> "Mon, Jan 18". Read as UTC so the day can't shift with the computer's time zone. */
export function formatHolidayDate(date: string, withYear = false): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: withYear ? undefined : "short",
    month: "short",
    day: "numeric",
    year: withYear ? "numeric" : undefined,
    timeZone: "UTC",
  });
}
