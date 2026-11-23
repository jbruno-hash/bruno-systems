import { describe, expect, test } from "vitest";
import { REQUIREMENTS } from "@/data/program";
import { DEFAULT_DATA } from "@/state/appData";
import { creditText, creditsFor, notOffered, pickRows, setPicked, totalCredits } from "./nextTerm";
import type { StudentProfile } from "./types";

const sample: StudentProfile = {
  ...DEFAULT_DATA.profile,
  year: "Junior",
  graduationTerm: "Spring 2028",
  major: "Business Administration",
  concentrations: ["Finance", "Business Analytics"],
};
const plan = (codes: string[]) => ({ creditTarget: 15, pickedCourseCodes: codes });

describe("credits (S3-2)", () => {
  test("every course is 3 credits, known or not", () => {
    expect(creditsFor("BFIN 322")).toBe(3);
    expect(creditsFor("MATH 114")).toBe(3);
    expect(totalCredits(["BFIN 322", "ECON 355", "BMIS 445", "OPER 340"])).toBe(12);
  });

  test("reads like the spec's example", () => {
    expect(creditText(12, 15)).toBe("12 of 15 credits");
  });
});

describe("pickRows (S3-1)", () => {
  test("lists every still-needed requirement, with categories marked", () => {
    const rows = pickRows(sample, [], []);
    expect(rows).toHaveLength(40);
    expect(rows.filter((r) => r.kind === "category")).toHaveLength(9);
    expect(rows.filter((r) => r.kind === "chooseOne")).toHaveLength(3);
  });

  test("taken requirements aren't listed", () => {
    const rows = pickRows(sample, ["bfin-322", "business-math:MATH 148"], []);
    expect(rows).toHaveLength(38);
    expect(rows.some((r) => r.kind === "course" && r.code === "BFIN 322")).toBe(false);
  });

  test("courses added by hand are listed once", () => {
    const accounting = { ...DEFAULT_DATA.profile, major: "Accounting" };
    expect(pickRows(accounting, [], ["BFIN 322", "ECON 355"])).toEqual([
      { kind: "course", code: "BFIN 322" },
      { kind: "course", code: "ECON 355" },
    ]);
    // Already a requirement row, so not repeated
    expect(pickRows(sample, [], ["BFIN 322"])).toHaveLength(40);
  });
});

describe("setPicked", () => {
  test("picks and unpicks", () => {
    expect(setPicked(plan([]), "BFIN 322", true).pickedCourseCodes).toEqual(["BFIN 322"]);
    expect(setPicked(plan(["BFIN 322", "ECON 355"]), "BFIN 322", false).pickedCourseCodes).toEqual(["ECON 355"]);
  });

  test("picking one course of a choose-one replaces the other", () => {
    const elective = REQUIREMENTS.find((r) => r.id === "finance-elective")!;
    const after = setPicked(plan(["ECON 355", "BFIN 324"]), "BFIN 426", true, elective);
    expect(after.pickedCourseCodes).toEqual(["ECON 355", "BFIN 426"]);
  });
});

describe("notOffered (S3-5)", () => {
  test("finds picked courses without Spring 2027 sections", () => {
    expect(notOffered(["BFIN 322", "BFIN 426", "MATH 114"])).toEqual(["BFIN 426", "MATH 114"]);
    expect(notOffered(["BFIN 322"])).toEqual([]);
  });
});
