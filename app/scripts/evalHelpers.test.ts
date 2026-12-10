// Checks the eval's own grading, so a wrong score can't come from a parsing bug. No API calls.
import { describe, expect, test } from "vitest";
import { describeLimit, limitsMatch, parseCsv, parseExpected, parseExpectedList, readEvalRows } from "./evalHelpers";

describe("parseExpected", () => {
  test.each([
    ["Never: before 9:00 AM Mon-Fri", { kind: "hard", days: "MTWRF", start: "00:00", end: "09:00" }],
    ["Never: Fri", { kind: "hard", days: "F", start: "00:00", end: "23:59" }],
    ["Never: from 2:00-5:00 PM Tue", { kind: "hard", days: "T", start: "14:00", end: "17:00" }],
    ["Never: after 6:00 PM Mon-Fri", { kind: "hard", days: "MTWRF", start: "18:00", end: "23:59" }],
    ["Prefer: finish by 5:30 PM Mon-Fri", { kind: "soft", days: "MTWRF", start: "17:30", end: "23:59" }],
    ["Prefer: before 10:00 AM Mon-Fri", { kind: "soft", days: "MTWRF", start: "00:00", end: "10:00" }],
    ["Prefer: start after 10:00 AM Mon-Fri", { kind: "soft", days: "MTWRF", start: "00:00", end: "10:00" }],
    ["Never: before 10:00 AM Tue Thu", { kind: "hard", days: "TR", start: "00:00", end: "10:00" }],
    ["Prefer: before 12:00 PM Mon-Fri", { kind: "soft", days: "MTWRF", start: "00:00", end: "12:00" }],
    ["Never after 5:00 PM Mon-Fri", { kind: "hard", days: "MTWRF", start: "17:00", end: "23:59" }],
    ["Never: from 11-1 PM Mon Wed", { kind: "hard", days: "MW", start: "11:00", end: "13:00" }],
    ["Never: before 9:00 AM", { kind: "hard", days: "MTWRF", start: "00:00", end: "09:00" }],
  ])("%s", (text, limit) => {
    expect(parseExpected(text)).toEqual(limit);
  });

  test("reports what it can't read instead of guessing", () => {
    expect(parseExpected("Maybe: before 9")).toHaveProperty("error");
    expect(parseExpected("Never: before 9 Mon-Fri")).toHaveProperty("error"); // no AM/PM
    expect(parseExpected("Never: sometime Mon")).toHaveProperty("error");
  });
});

describe("parseExpectedList", () => {
  test('"No limits" expects an empty list', () => {
    expect(parseExpectedList("No limits")).toEqual([]);
    expect(parseExpectedList(" no limits. ")).toEqual([]);
  });
  test("anything else is one limit", () => {
    expect(parseExpectedList("Never: Fri")).toEqual([{ kind: "hard", days: "F", start: "00:00", end: "23:59" }]);
    expect(parseExpectedList("nonsense")).toHaveProperty("error");
  });
  test('"No limits" passes only when the model returned nothing', () => {
    expect(limitsMatch([], parseExpectedList("No limits") as [])).toBe(true);
    expect(limitsMatch([{ kind: "hard", days: "F", start: "00:00", end: "23:59" }], [])).toBe(false);
  });
});

describe("limitsMatch", () => {
  const nine = { kind: "hard" as const, days: "MTWRF", start: "00:00", end: "09:00" };
  test("same kind, days and times pass", () => expect(limitsMatch([nine], [nine])).toBe(true));
  test("days in another order still pass", () => expect(limitsMatch([{ ...nine, days: "RT" }], [{ ...nine, days: "TR" }])).toBe(true));
  test("Never vs Prefer fails", () => expect(limitsMatch([{ ...nine, kind: "soft" }], [nine])).toBe(false));
  test("different days fail", () => expect(limitsMatch([{ ...nine, days: "MWF" }], [nine])).toBe(false));
  test("different time fails", () => expect(limitsMatch([{ ...nine, end: "10:00" }], [nine])).toBe(false));
  test("an extra or missing limit fails", () => {
    expect(limitsMatch([nine, { ...nine, days: "F" }], [nine])).toBe(false);
    expect(limitsMatch([], [nine])).toBe(false);
  });
});

describe("CSV reading", () => {
  test("handles quotes, CRLF, a missing final newline, and trims fields", () => {
    expect(parseCsv('a,b\r\n1,"x, ""y"""\n2,z')).toEqual([["a", "b"], ["1", 'x, "y"'], ["2", "z"]]);
    const rows = readEvalRows("id,input,expected,check\n10, No night classes,Never after 5:00 PM Mon-Fri,limits match");
    expect(rows).toEqual([{ id: "10", input: "No night classes", expected: "Never after 5:00 PM Mon-Fri", check: "limits match" }]);
  });
});

test("describeLimit uses the form's wording", () => {
  expect(describeLimit({ kind: "soft", days: "F", start: "15:00", end: "23:59" })).toBe("Prefer: Prefer to finish by 3:00 PM on Fri");
});
