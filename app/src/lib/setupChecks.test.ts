import { describe, expect, test } from "vitest";
import { DEFAULT_DATA } from "@/state/appData";
import { checkYearStep, graduationTermProblem } from "./setupChecks";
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
