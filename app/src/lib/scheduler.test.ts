import { describe, expect, test } from "vitest";
import { getCatalog, sectionName, sectionsFor } from "@/data/catalog";
import { PRESETS, makeLimit, sectionHitsLimit } from "./limits";
import { allowedSections, buildSchedules } from "./scheduler";
import { sectionsOverlap } from "./time";
import type { Section, TimeLimit } from "./types";

const [before9, finishBy530] = PRESETS;
const five = ["BFIN 322", "ECON 355", "BMIS 445", "OPER 340", "BMIS 301"];

/** A slow, obviously-correct version to compare against: try every combination, then filter. */
function bruteForce(codes: string[], limits: TimeLimit[]): Section[][] {
  const hard = limits.filter((l) => l.kind === "hard");
  let all: Section[][] = [[]];
  for (const code of codes) all = all.flatMap((combo) => sectionsFor(code).map((s) => [...combo, s]));
  return all.filter(
    (combo) =>
      combo.every((s) => sectionsFor(s.courseCode).length === 1 || !hard.some((l) => sectionHitsLimit(s, l))) &&
      combo.every((a, i) => combo.slice(i + 1).every((b) => !sectionsOverlap(a, b))),
  );
}
const names = (schedules: Section[][]) => schedules.map((s) => s.map(sectionName).join(" ")).sort();

describe("allowedSections", () => {
  test("drops sections that break a hard limit", () => {
    expect(allowedSections("BFIN 322", [before9]).map(sectionName)).toEqual(["BFIN 322-02", "BFIN 322-03"]);
  });

  test("a course's only section is kept even when it breaks a hard limit (Only section offered)", () => {
    expect(allowedSections("BFIN 324", [before9]).map(sectionName)).toEqual(["BFIN 324-01"]);
  });

  test("soft preferences never drop a section", () => {
    expect(allowedSections("BMIS 445", [finishBy530])).toHaveLength(1);
  });
});

describe("buildSchedules (S3-6)", () => {
  test("one section of every picked course, in pick order", () => {
    const schedules = buildSchedules(five, []);
    expect(schedules.length).toBeGreaterThan(0);
    for (const s of schedules) expect(s.map((x) => x.courseCode)).toEqual(five);
  });

  test("no two sections overlap", () => {
    for (const s of buildSchedules(five, [])) {
      s.forEach((a, i) => s.slice(i + 1).forEach((b) => expect(sectionsOverlap(a, b)).toBe(false)));
    }
  });

  test("BFIN 322-01 and ECON 355-01 (both MWF 8:00) never appear together", () => {
    const together = buildSchedules(five, []).filter((s) =>
      ["BFIN 322-01", "ECON 355-01"].every((n) => s.map(sectionName).includes(n)),
    );
    expect(together).toEqual([]);
  });

  test("no section breaks a hard limit", () => {
    for (const s of buildSchedules(five, [before9])) for (const x of s) expect(sectionHitsLimit(x, before9)).toBe(false);
  });

  test("matches the try-everything version, with and without limits", () => {
    const noonOff = makeLimit("hard", "MTWRF", "12:00 PM", "1:00 PM");
    for (const limits of [[], [before9], [before9, finishBy530], [noonOff]]) {
      expect(names(buildSchedules(five, limits))).toEqual(names(bruteForce(five, limits)));
    }
  });

  test("the five sample courses with no limits give 10 schedules", () => {
    // BFIN 322 (3) × ECON 355 (2) × BMIS 445 (1) × OPER 340 (1) × BMIS 301 (2) = 12 combinations.
    // The only clash is BFIN 322-01 with ECON 355-01 (both MWF 8:00), which rules out 2 (one per BMIS 301 section).
    // BFIN 322-03 (TR until 2:30) and BMIS 301-02 (TR from 2:40) only come close, so they stay.
    expect(buildSchedules(five, [])).toHaveLength(10);
  });

  test("'No classes before 9:00 AM' leaves 4 of them", () => {
    // Drops BFIN 322-01 and ECON 355-01: 2 × 1 × 1 × 1 × 2 = 4, with no clashes left.
    expect(buildSchedules(five, [before9])).toHaveLength(4);
  });

  test("a course with no sections gives no schedules", () => {
    expect(buildSchedules(["BFIN 322", "BFIN 426"], [])).toEqual([]);
  });

  test("BFIN 324 (only section TR 7:30 AM) still schedules with 'No classes before 9:00 AM'", () => {
    // BFIN 322-01 is dropped (8:00 AM, and BFIN 322 has other sections); 02 and 03 fit around BFIN 324.
    expect(names(buildSchedules(["BFIN 322", "BFIN 324"], [before9]))).toEqual(["BFIN 322-02 BFIN 324-01", "BFIN 322-03 BFIN 324-01"]);
  });

  test("nothing picked gives nothing", () => {
    expect(buildSchedules([], [])).toEqual([]);
  });

  test("six courses build in well under 5 seconds (NFR-2)", () => {
    const six = ["BFIN 322", "BFIN 367", "BFIN 422", "BMIS 301", "BMIS 302", "BMIS 342"];
    const start = performance.now();
    const schedules = buildSchedules(six, []);
    expect(performance.now() - start).toBeLessThan(5000);
    expect(names(schedules)).toEqual(names(bruteForce(six, [])));
  });

  test("every sample course at once (12 offered courses) still finishes quickly", () => {
    const offered = [...new Set(getCatalog().sections.map((s) => s.courseCode))];
    const start = performance.now();
    buildSchedules(offered, []);
    expect(performance.now() - start).toBeLessThan(5000);
  });
});
