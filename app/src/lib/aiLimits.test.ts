import { describe, expect, test } from "vitest";
import { ParsedLimitsSchema, toTimeLimits } from "./aiLimits";
import { makeLimit } from "./limits";

describe("toTimeLimits (AI-1 to AI-3)", () => {
  test("AI-1: 'before 10' becomes 'No classes before 10:00 AM' under Never", () => {
    const { limits, added } = toTimeLimits([{ kind: "hard", days: "MTWRF", start: "00:00", end: "10:00" }], []);
    expect(added).toBe(1);
    expect(limits[0]).toMatchObject({ kind: "hard", label: "No classes before 10:00 AM" });
  });

  test("AI-2: soft 'done by 3 on Fridays' goes under Prefer, Fri only", () => {
    const { limits } = toTimeLimits([{ kind: "soft", days: "F", start: "15:00", end: "23:59" }], []);
    expect(limits[0]).toMatchObject({ kind: "soft", days: "F", label: "Prefer to finish by 3:00 PM on Fri" });
  });

  test("R means Thursday", () => {
    const { limits } = toTimeLimits([{ kind: "hard", days: "TR", start: "12:00", end: "13:00" }], []);
    expect(limits[0].label).toBe("No classes 12:00 PM–1:00 PM on Tue, Thu");
  });

  test("AI-3: added to what is already in the form; a limit already there is skipped", () => {
    const existing = [makeLimit("hard", "MTWRF", "12:00 AM", "10:00 AM")];
    const { limits, added, skipped } = toTimeLimits(
      [
        { kind: "hard", days: "MTWRF", start: "00:00", end: "10:00" },
        { kind: "soft", days: "MTWRF", start: "17:30", end: "23:59" },
      ],
      existing,
    );
    expect(limits).toHaveLength(2);
    expect(limits[0]).toBe(existing[0]);
    expect(added).toBe(1);
    expect(skipped).toBe(1);
  });

  test("a range whose end isn't after its start is skipped", () => {
    const { limits, skipped } = toTimeLimits([{ kind: "hard", days: "M", start: "15:00", end: "09:00" }], []);
    expect(limits).toEqual([]);
    expect(skipped).toBe(1);
  });
});

describe("ParsedLimitsSchema", () => {
  const ok = { limits: [{ kind: "hard", days: "MWF", start: "08:00", end: "09:30" }], notUnderstood: ["only on odd weeks"] };

  test("accepts a well-formed answer", () => {
    expect(ParsedLimitsSchema.safeParse(ok).success).toBe(true);
  });

  test.each([
    ["an hour past 23", { ...ok.limits[0], start: "25:00" }],
    ["a time without a leading zero", { ...ok.limits[0], start: "8:00" }],
    ["day names instead of letters", { ...ok.limits[0], days: "Mon" }],
    ["letters out of order", { ...ok.limits[0], days: "FM" }],
    ["no days", { ...ok.limits[0], days: "" }],
    ["an unknown kind", { ...ok.limits[0], kind: "never" }],
  ])("rejects %s", (_name, limit) => {
    expect(ParsedLimitsSchema.safeParse({ ...ok, limits: [limit] }).success).toBe(false);
  });

  test("rejects a missing field", () => {
    expect(ParsedLimitsSchema.safeParse({ limits: [] }).success).toBe(false);
  });
});
