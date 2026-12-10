// Helpers for scripts/run-eval.ts: read specs/ai-eval.csv, turn its plain-English "expected"
// column into limits, and compare them with what the model returned.
import { fromTimeInput, makeLimit } from "../src/lib/limits";
import type { ParsedLimit } from "../src/lib/aiLimits";

export interface EvalRow {
  id: string;
  input: string;
  expected: string;
  check: string;
}

/** Splits CSV text into rows of fields. Handles "quoted, fields" and "" inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim() !== ""));
}

/** Reads the eval CSV (header: id,input,expected,check) into rows, trimming each field. */
export function readEvalRows(csv: string): EvalRow[] {
  const [header, ...rows] = parseCsv(csv);
  const col = (name: string) => {
    const i = header.findIndex((h) => h.trim().toLowerCase() === name);
    if (i < 0) throw new Error(`specs/ai-eval.csv has no "${name}" column.`);
    return i;
  };
  const [id, input, expected, check] = ["id", "input", "expected", "check"].map(col);
  return rows.map((r) => ({ id: r[id]?.trim() ?? "", input: r[input]?.trim() ?? "", expected: r[expected]?.trim() ?? "", check: r[check]?.trim() ?? "" }));
}

const DAY_LETTER: Record<string, string> = { mon: "M", tue: "T", wed: "W", thu: "R", fri: "F" };
const DAY_ORDER = "MTWRF";

/** Day letters in M T W R F order, each once. */
export function normalizeDays(days: string): string {
  return [...DAY_ORDER].filter((d) => days.includes(d)).join("");
}

/** "9:00 AM" -> minutes. A missing AM/PM returns { minutes (as if AM), meridiem: null }. */
function readTime(text: string): { minutes: number; meridiem: "AM" | "PM" | null } | null {
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i.exec(text.trim());
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2] ?? 0);
  if (hour > 12 || minute > 59) return null;
  const meridiem = m[3] ? (m[3].toUpperCase() as "AM" | "PM") : null;
  const hour24 = meridiem === "PM" ? (hour % 12) + 12 : hour % 12;
  return { minutes: hour24 * 60 + minute, meridiem };
}

const hhmm = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/**
 * Turns an "expected" value from the CSV into the limit it describes, using the same conventions
 * as the prompt and lib/limits.ts. Examples:
 *   "Never: before 9:00 AM Mon-Fri"       -> hard MTWRF 00:00-09:00
 *   "Never: Fri"                          -> hard F     00:00-23:59 (the whole day)
 *   "Never: from 2:00-5:00 PM Tue"        -> hard T     14:00-17:00
 *   "Prefer: finish by 5:30 PM Mon-Fri"   -> soft MTWRF 17:30-23:59
 *   "Prefer: start after 10:00 AM Mon-Fri"-> soft MTWRF 00:00-10:00
 * The colon after Never/Prefer is optional. Returns an error message if it can't be read.
 */
export function parseExpected(expected: string): ParsedLimit | { error: string } {
  const head = /^\s*(never|prefer)\s*:?\s*(.*)$/i.exec(expected);
  if (!head) return { error: `starts with neither "Never" nor "Prefer"` };
  const kind = head[1].toLowerCase() === "never" ? "hard" : "soft";
  let rest = head[2].trim();

  // Days come last: "Mon-Fri", or day names like "Tue Thu". None given means every weekday.
  let days = "MTWRF";
  const dayMatch = /((?:mon|tue|wed|thu|fri)(?:\s*-\s*(?:mon|tue|wed|thu|fri))?(?:[\s,]+(?:and\s+)?(?:mon|tue|wed|thu|fri))*)\s*$/i.exec(rest);
  if (dayMatch) {
    const part = dayMatch[1].toLowerCase();
    const range = /^(mon|tue|wed|thu|fri)\s*-\s*(mon|tue|wed|thu|fri)$/.exec(part);
    if (range) {
      days = DAY_ORDER.slice(DAY_ORDER.indexOf(DAY_LETTER[range[1]]), DAY_ORDER.indexOf(DAY_LETTER[range[2]]) + 1);
    } else {
      days = normalizeDays((part.match(/mon|tue|wed|thu|fri/g) ?? []).map((d) => DAY_LETTER[d]).join(""));
    }
    rest = rest.slice(0, dayMatch.index).trim();
  }
  if (!days) return { error: "no days could be read" };

  const time = (t: string) => {
    const r = readTime(t);
    return r && r.meridiem ? r.minutes : null;
  };

  let start: number | null;
  let end: number | null;
  let m: RegExpExecArray | null;
  if (rest === "") {
    [start, end] = [0, 23 * 60 + 59];
  } else if ((m = /^(?:before|start after)\s+(.+)$/i.exec(rest))) {
    [start, end] = [0, time(m[1])];
  } else if ((m = /^(?:after|finish by|done by)\s+(.+)$/i.exec(rest))) {
    [start, end] = [time(m[1]), 23 * 60 + 59];
  } else if ((m = /^(?:from\s+)?(.+?)\s*-\s*(.+)$/i.exec(rest))) {
    // "2:00-5:00 PM": a start with no AM/PM takes the end's, and moves to the morning if that puts it after the end.
    const a = readTime(m[1]);
    const b = readTime(m[2]);
    if (!a || !b || !b.meridiem) return { error: `can't read the times in "${rest}"` };
    end = b.minutes;
    start = a.meridiem ? a.minutes : a.minutes + (b.meridiem === "PM" ? 12 * 60 : 0);
    if (!a.meridiem && start >= end) start -= 12 * 60;
  } else {
    return { error: `can't read "${rest}"` };
  }
  if (start === null || end === null) return { error: `can't read the time in "${rest}" (include AM or PM)` };
  return { kind, days, start: hhmm(start), end: hhmm(end) };
}

/**
 * The limits a row expects. "No limits" (any capitals) means the model should return none,
 * e.g. for off-topic text. Anything else is one limit, read by parseExpected.
 */
export function parseExpectedList(expected: string): ParsedLimit[] | { error: string } {
  if (/^\s*no limits\s*\.?\s*$/i.test(expected)) return [];
  const one = parseExpected(expected);
  return "error" in one ? one : [one];
}

const key = (l: ParsedLimit) => `${l.kind}|${normalizeDays(l.days)}|${l.start}|${l.end}`;

/** Pass when the model returned exactly the expected limits: same Never/Prefer, days, and times, nothing extra. */
export function limitsMatch(got: ParsedLimit[], expected: ParsedLimit[]): boolean {
  const a = got.map(key).sort();
  const b = expected.map(key).sort();
  return a.length === b.length && a.every((k, i) => k === b[i]);
}

/** A limit written the way the form shows it, e.g. "Never: No classes before 9:00 AM". */
export function describeLimit(l: ParsedLimit): string {
  const start = fromTimeInput(l.start);
  const end = fromTimeInput(l.end);
  const box = l.kind === "hard" ? "Never" : "Prefer";
  return start && end ? `${box}: ${makeLimit(l.kind, normalizeDays(l.days), start, end).label}` : `${box}: ${l.days} ${l.start}-${l.end}`;
}
