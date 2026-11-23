import { describe, expect, test } from "vitest";
import { REQUIREMENTS } from "@/data/program";
import { DEFAULT_DATA } from "@/state/appData";
import {
  isDone,
  leftText,
  optionId,
  progressFor,
  requirementsFor,
  stillNeeded,
  tooManyPerTerm,
} from "./requirements";
import type { Requirement, StudentProfile } from "./types";

const profile = (changes: Partial<StudentProfile>): StudentProfile => ({ ...DEFAULT_DATA.profile, ...changes });
const sample = profile({
  year: "Junior",
  graduationTerm: "Spring 2028",
  major: "Business Administration",
  concentrations: ["Finance", "Business Analytics"],
});
const req = (id: string): Requirement => REQUIREMENTS.find((r) => r.id === id)!;

describe("requirementsFor (S1-1)", () => {
  test("the full sample program has all 40 requirements, university core included", () => {
    const reqs = requirementsFor(sample);
    expect(reqs).toHaveLength(40);
    expect(reqs.some((r) => r.label === "Core History")).toBe(true);
  });

  test("only chosen concentrations are included", () => {
    const financeOnly = requirementsFor({ ...sample, concentrations: ["Finance"] });
    expect(financeOnly).toHaveLength(35);
    expect(financeOnly.some((r) => r.group === "business analytics")).toBe(false);
    expect(requirementsFor({ ...sample, concentrations: [] })).toHaveLength(30);
  });

  test("Marketing has no data, so it adds nothing", () => {
    expect(requirementsFor({ ...sample, concentrations: ["Marketing"] })).toHaveLength(30);
  });

  test("a program without data has no requirements", () => {
    expect(requirementsFor(profile({ major: "Accounting" }))).toEqual([]);
    expect(requirementsFor(profile({}))).toEqual([]);
  });
});

describe("isDone", () => {
  test("a course is done when its box is checked", () => {
    expect(isDone(req("engl-101"), [])).toBe(false);
    expect(isDone(req("engl-101"), ["engl-101"])).toBe(true);
  });

  test("a core category is one box (S1-4)", () => {
    expect(isDone(req("core-history"), ["core-history"])).toBe(true);
  });

  test("a choose-one is done when any one of its courses is checked (S1-3)", () => {
    const math = req("business-math");
    expect(isDone(math, [])).toBe(false);
    expect(optionId(math, "MATH 148")).toBe("business-math:MATH 148");
    expect(isDone(math, ["business-math:MATH 148"])).toBe(true);
    expect(isDone(math, ["business-math:MATH 114", "business-math:MATH 157"])).toBe(true);
  });
});

describe("counting what's left (S1-2, S1-7)", () => {
  test("checking requirements removes them from Still needed", () => {
    const reqs = requirementsFor(sample);
    const left = stillNeeded(reqs, ["engl-101", "core-history", "business-math:MATH 148"]);
    expect(left).toHaveLength(37);
    expect(left.map((r) => r.id)).not.toContain("business-math");
  });

  test("the count reads like the spec's example", () => {
    expect(leftText(14, 3)).toBe("14 requirements left over 3 terms");
    expect(leftText(1, 1)).toBe("1 requirement left over 1 term");
  });

  test("more than 6 courses a term triggers the warning; exactly 6 doesn't", () => {
    expect(tooManyPerTerm(19, 3)).toBe(true);
    expect(tooManyPerTerm(18, 3)).toBe(false);
    expect(tooManyPerTerm(14, 3)).toBe(false);
    expect(tooManyPerTerm(10, 0)).toBe(false); // no valid graduation term yet
  });

  test("progressFor: a junior graduating May 2028 who has checked 26 requirements", () => {
    const taken = requirementsFor(sample)
      .slice(0, 26)
      .map((r) => (r.type === "chooseOne" ? optionId(r, r.courseCodes[0]) : r.id));
    const p = progressFor(sample, taken);
    expect(p.left).toBe(14);
    expect(p.terms).toBe(3);
    expect(p.text).toBe("14 requirements left over 3 terms");
    expect(p.tooMany).toBe(false);
  });

  test("progressFor: nothing checked yet is 40 over 3 terms, which is too many", () => {
    const p = progressFor(sample, []);
    expect(p.text).toBe("40 requirements left over 3 terms");
    expect(p.tooMany).toBe(true);
  });
});
