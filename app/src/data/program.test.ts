import { describe, expect, test } from "vitest";
import { CONCENTRATION_GROUPS, REQUIREMENTS, SUPPORTED_MAJOR } from "./program";

const inGroup = (group: string) => REQUIREMENTS.filter((r) => r.group === group);

describe("sample program", () => {
  test("is Business Administration with Finance and Business Analytics", () => {
    expect(SUPPORTED_MAJOR).toBe("Business Administration");
    expect(Object.keys(CONCENTRATION_GROUPS)).toEqual(["Finance", "Business Analytics"]);
  });

  test("university core: 6 courses and 9 categories", () => {
    const core = inGroup("university core");
    expect(core.filter((r) => r.type === "course").map((r) => r.label)).toEqual([
      "ENGL 101",
      "PHIL 101 Reasoning",
      "COMM 100",
      "First Year Seminar 193",
      "PHIL 201 Human Nature",
      "PHIL 301 Ethics",
    ]);
    const categories = core.filter((r) => r.type === "category");
    expect(categories).toHaveLength(9);
    expect(categories.map((r) => r.label)).toContain("Core History");
    expect(categories.every((r) => r.courseCodes.length === 0)).toBe(true);
  });

  test("business core: 13 courses and 2 choose-one groups", () => {
    const business = inGroup("business core");
    expect(business.filter((r) => r.type === "course")).toHaveLength(13);
    expect(business.filter((r) => r.type === "chooseOne").map((r) => r.courseCodes)).toEqual([
      ["MATH 114", "MATH 148", "MATH 157"],
      ["BUSN 230", "MATH 321"],
    ]);
  });

  test("finance: 4 courses and an elective from 8 choices", () => {
    const finance = inGroup("finance");
    expect(finance.filter((r) => r.type === "course").map((r) => r.courseCodes[0])).toEqual([
      "BFIN 322",
      "BFIN 367",
      "BFIN 422",
      "BFIN 423",
    ]);
    const elective = finance.find((r) => r.type === "chooseOne");
    expect(elective?.courseCodes).toHaveLength(8);
    expect(elective?.courseCodes).toContain("BFIN 429C");
  });

  test("business analytics: 5 courses", () => {
    expect(inGroup("business analytics").map((r) => r.courseCodes[0])).toEqual([
      "BMIS 301",
      "BMIS 302",
      "BMIS 342",
      "ECON 355",
      "BMIS 445",
    ]);
  });

  test("40 requirements in all, each with a unique id and 3 credits", () => {
    expect(REQUIREMENTS).toHaveLength(40);
    expect(new Set(REQUIREMENTS.map((r) => r.id)).size).toBe(40);
    expect(REQUIREMENTS.every((r) => r.credits === 3)).toBe(true);
  });
});
