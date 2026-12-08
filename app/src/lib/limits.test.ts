import { describe, expect, test } from "vitest";
import { sectionsFor } from "@/data/sections";
import { PRESETS, addLimit, fromTimeInput, makeLabel, makeLimit, rangeProblem, sectionHitsLimit, toTimeInput } from "./limits";

describe("rangeProblem (S2-3)", () => {
  test("end at or before start isn't allowed", () => {
    expect(rangeProblem("1:00 PM", "12:00 PM")).toBe("End time must be after start time.");
    expect(rangeProblem("1:00 PM", "1:00 PM")).toBe("End time must be after start time.");
    expect(rangeProblem("12:00 PM", "1:00 PM")).toBeNull();
  });
});

describe("time box conversion", () => {
  test("24-hour browser values to spec times and back", () => {
    expect(fromTimeInput("09:00")).toBe("9:00 AM");
    expect(fromTimeInput("17:30")).toBe("5:30 PM");
    expect(fromTimeInput("00:00")).toBe("12:00 AM");
    expect(fromTimeInput("")).toBeNull();
    expect(toTimeInput("5:30 PM")).toBe("17:30");
    expect(toTimeInput("9:00 AM")).toBe("09:00");
  });
});

describe("makeLabel", () => {
  test("the user stories' two examples (S2-1, S2-2)", () => {
    expect(makeLabel("hard", "MTWRF", "12:00 AM", "9:00 AM")).toBe("No classes before 9:00 AM");
    expect(makeLabel("soft", "MTWRF", "5:30 PM", "11:59 PM")).toBe("Prefer to finish by 5:30 PM");
  });

  test("other ranges and days", () => {
    expect(makeLabel("hard", "MTWRF", "12:00 PM", "1:00 PM")).toBe("No classes 12:00 PM–1:00 PM");
    expect(makeLabel("hard", "F", "1:00 PM", "11:59 PM")).toBe("No classes after 1:00 PM on Fri");
    expect(makeLabel("soft", "TR", "12:00 AM", "10:00 AM")).toBe("Prefer to start after 10:00 AM on Tue, Thu");
    expect(makeLabel("soft", "MWF", "12:00 PM", "1:00 PM")).toBe("Prefer free 12:00 PM–1:00 PM on Mon, Wed, Fri");
  });

  test("a whole day", () => {
    expect(makeLabel("soft", "F", "12:00 AM", "11:59 PM")).toBe("Prefer no classes on Fri");
    expect(makeLabel("hard", "TR", "12:00 AM", "11:59 PM")).toBe("No classes on Tue, Thu");
  });
});

describe("addLimit", () => {
  const noonBreak = makeLimit("hard", "MTWRF", "12:00 PM", "1:00 PM");

  test("adds a valid limit", () => {
    expect(addLimit([], noonBreak)).toEqual({ limits: [noonBreak] });
  });

  test("refuses a backwards range or a repeat", () => {
    expect(addLimit([], makeLimit("soft", "MTWRF", "3:00 PM", "2:00 PM"))).toEqual({ error: "End time must be after start time." });
    expect(addLimit([noonBreak], makeLimit("hard", "MTWRF", "12:00 PM", "1:00 PM"))).toEqual({
      error: "That limit is already saved.",
    });
  });

  test("the same times can be both a hard limit and a preference", () => {
    const result = addLimit([noonBreak], makeLimit("soft", "MTWRF", "12:00 PM", "1:00 PM"));
    expect("limits" in result && result.limits).toHaveLength(2);
  });
});

describe("sectionHitsLimit with the presets", () => {
  const [before9, finishBy530] = PRESETS;

  test("BFIN 324 at 7:30 AM breaks 'No classes before 9:00 AM'", () => {
    expect(sectionHitsLimit(sectionsFor("BFIN 324")[0], before9)).toBe(true);
  });

  test("BMIS 301-01 at exactly 9:00 AM doesn't", () => {
    expect(sectionHitsLimit(sectionsFor("BMIS 301")[0], before9)).toBe(false);
  });

  test("BMIS 445 until 8:30 PM misses 'Prefer to finish by 5:30 PM'; BFIN 423-02 starting 5:45 PM too", () => {
    expect(sectionHitsLimit(sectionsFor("BMIS 445")[0], finishBy530)).toBe(true);
    expect(sectionHitsLimit(sectionsFor("BFIN 423")[1], finishBy530)).toBe(true);
    expect(sectionHitsLimit(sectionsFor("OPER 340")[0], finishBy530)).toBe(false);
  });
});

describe("acceptance criteria: S2", () => {
  const saved = [makeLimit("hard", "MTWRF", "12:00 AM", "9:00 AM")];

  test("S2: does not save a time range whose end time is the same as its start time", () => {
    const result = addLimit(saved, makeLimit("hard", "MTWRF", "2:00 PM", "2:00 PM"));
    expect(result).toEqual({ error: "End time must be after start time." });
    expect(saved).toHaveLength(1); // the saved list is unchanged
  });

  test("S2: does not save a time range whose end time is before its start time", () => {
    const result = addLimit(saved, makeLimit("soft", "MTWRF", "4:00 PM", "3:00 PM"));
    expect(result).toEqual({ error: "End time must be after start time." });
  });
});
