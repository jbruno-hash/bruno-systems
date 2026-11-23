import { describe, expect, test } from "vitest";
import { dayLetters, toMinutes } from "@/lib/time";
import { REQUIREMENTS } from "./program";
import { COURSES, SECTIONS, findCourse, sectionName, sectionsFor } from "./sections";

describe("Spring 2027 sample sections", () => {
  test("13 courses, all 3 credits", () => {
    expect(COURSES).toHaveLength(13);
    expect(COURSES.every((c) => c.credits === 3)).toBe(true);
  });

  test("section counts match the spec's table", () => {
    const counts = Object.fromEntries(COURSES.map((c) => [c.code, sectionsFor(c.code).length]));
    expect(counts).toEqual({
      "BFIN 322": 3,
      "BFIN 367": 2,
      "BFIN 422": 2,
      "BFIN 423": 2,
      "BFIN 324": 1,
      "BFIN 426": 0,
      "BMIS 301": 2,
      "BMIS 302": 2,
      "BMIS 342": 2,
      "ECON 355": 2,
      "BMIS 445": 1,
      "OPER 340": 1,
      "BUSN 481": 2,
    });
    expect(SECTIONS).toHaveLength(22);
  });

  test("BFIN 426 isn't offered next term", () => {
    expect(sectionsFor("BFIN 426")).toEqual([]);
  });

  test("BFIN 324's only section is TR 7:30–8:45 AM", () => {
    expect(sectionsFor("BFIN 324")).toEqual([
      { courseCode: "BFIN 324", sectionId: "01", days: "TR", startTime: "7:30 AM", endTime: "8:45 AM" },
    ]);
  });

  test("BMIS 445's only section is W 6:00–8:30 PM", () => {
    const [only] = sectionsFor("BMIS 445");
    expect(sectionsFor("BMIS 445")).toHaveLength(1);
    expect(sectionName(only)).toBe("BMIS 445-01");
    expect([only.days, only.startTime, only.endTime]).toEqual(["W", "6:00 PM", "8:30 PM"]);
  });

  test("every time has AM or PM, every end is after its start, and days are real weekdays", () => {
    for (const s of SECTIONS) {
      expect(s.startTime).toMatch(/ (AM|PM)$/);
      expect(s.endTime).toMatch(/ (AM|PM)$/);
      expect(toMinutes(s.endTime)).toBeGreaterThan(toMinutes(s.startTime));
      expect(() => dayLetters(s.days)).not.toThrow();
    }
  });

  test("every section belongs to a listed course, and no section id repeats within a course", () => {
    for (const s of SECTIONS) expect(findCourse(s.courseCode)).toBeDefined();
    const names = SECTIONS.map(sectionName);
    expect(new Set(names).size).toBe(names.length);
  });

  test("every sample course is a course the program requires (directly or as a choose-one option)", () => {
    const required = new Set(REQUIREMENTS.flatMap((r) => r.courseCodes));
    for (const c of COURSES) expect(required.has(c.code)).toBe(true);
  });

  test("findCourse returns undefined for a course with no sample data", () => {
    expect(findCourse("MATH 114")).toBeUndefined();
  });
});
