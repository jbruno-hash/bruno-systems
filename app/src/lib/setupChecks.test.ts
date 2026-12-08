import { describe, expect, test } from "vitest";
import { DEFAULT_DATA } from "@/state/appData";
import { checkProgramStep, checkYearStep, graduationTermProblem, unsupportedPrograms } from "./setupChecks";
import type { StudentProfile } from "./types";

const profile = (changes: Partial<StudentProfile>): StudentProfile => ({ ...DEFAULT_DATA.profile, ...changes });

describe("step 1 check (S1-5, S1-6)", () => {
  test("missing year comes first", () => {
    expect(checkYearStep(profile({}))).toBe("Choose your year to continue.");
    expect(checkYearStep(profile({ graduationTerm: "Spring 2028" }))).toBe("Choose your year to continue.");
  });

  test("then missing graduation term", () => {
    expect(checkYearStep(profile({ year: "Junior" }))).toBe("Choose your graduation term to continue.");
  });

  test("the current term or an earlier one isn't allowed", () => {
    expect(checkYearStep(profile({ year: "Junior", graduationTerm: "Fall 2026" }))).toBe(
      "Pick a graduation term after Fall 2026.",
    );
    expect(checkYearStep(profile({ year: "Junior", graduationTerm: "Spring 2026" }))).toBe(
      "Pick a graduation term after Fall 2026.",
    );
  });

  test("a year and a future graduation term pass", () => {
    expect(checkYearStep(profile({ year: "Junior", graduationTerm: "Spring 2028" }))).toBeNull();
    expect(checkYearStep(profile({ year: "Senior", graduationTerm: "Spring 2027" }))).toBeNull();
  });

  test("the graduation message shows even before a year is picked", () => {
    expect(graduationTermProblem(profile({ graduationTerm: "Fall 2026" }))).toBe(
      "Pick a graduation term after Fall 2026.",
    );
    expect(graduationTermProblem(profile({}))).toBeNull();
  });
});

describe("step 2 check and unsupported programs (S1-5, S1-8)", () => {
  test("a major is required", () => {
    expect(checkProgramStep(profile({}))).toBe("Choose your major to continue.");
    expect(checkProgramStep(profile({ major: "Accounting" }))).toBeNull();
    expect(checkProgramStep(profile({ major: "Business Administration" }))).toBeNull();
  });

  test("the sample program is fully supported", () => {
    expect(
      unsupportedPrograms(profile({ major: "Business Administration", concentrations: ["Finance", "Business Analytics"] })),
    ).toEqual([]);
  });

  test("other majors, Marketing, and every minor aren't available yet", () => {
    expect(unsupportedPrograms(profile({ major: "Accounting" }))).toEqual(["Accounting"]);
    expect(
      unsupportedPrograms(
        profile({ major: "Business Administration", concentrations: ["Finance", "Marketing"], minors: ["Spanish"] }),
      ),
    ).toEqual(["Marketing concentration", "Spanish minor"]);
  });
});

describe("acceptance criteria: S1", () => {
  test("S1: rejects a graduation term that is the current term", () => {
    expect(graduationTermProblem(profile({ graduationTerm: "Fall 2026" }))).toBe("Pick a graduation term after Fall 2026.");
  });

  test("S1: rejects a graduation term in the past", () => {
    expect(graduationTermProblem(profile({ graduationTerm: "Spring 2026" }))).toBe("Pick a graduation term after Fall 2026.");
  });

  test("S1: accepts the very next term as a graduation term", () => {
    expect(graduationTermProblem(profile({ graduationTerm: "Spring 2027" }))).toBeNull();
  });
});
