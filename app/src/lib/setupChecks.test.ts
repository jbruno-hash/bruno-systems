import { describe, expect, test } from "vitest";
import { DEFAULT_DATA } from "@/state/appData";
import { checkProgramStep, checkYearStep, cleanLoadedData, graduationTermProblem } from "./setupChecks";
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

describe("step 2 check (S1-5, rule R8)", () => {
  test("a major is required", () => {
    expect(checkProgramStep(profile({}))).toBe("Choose your major to continue.");
    expect(checkProgramStep(profile({ major: "MAJ_ACCT" }))).toBeNull();
  });

  test("Business Administration needs at least one concentration", () => {
    expect(checkProgramStep(profile({ major: "MAJ_BUAD" }))).toBe("Choose at least one concentration to continue.");
    expect(checkProgramStep(profile({ major: "MAJ_BUAD", concentrations: ["CON_FINC"] }))).toBeNull();
  });

  test("International Business only as a second concentration", () => {
    expect(checkProgramStep(profile({ major: "MAJ_BUAD", concentrations: ["CON_INTB"] }))).toBe(
      "International Business can only be added as a second concentration. Choose another concentration too.",
    );
    expect(checkProgramStep(profile({ major: "MAJ_BUAD", concentrations: ["CON_FINC", "CON_INTB"] }))).toBeNull();
    // programs.csv: "Second concentration only (or with the Accounting major)"
    expect(checkProgramStep(profile({ major: "MAJ_ACCT", concentrations: ["CON_INTB"] }))).toBeNull();
  });
});

describe("cleanLoadedData", () => {
  test("saved data from the fake-data version goes back to the program step", () => {
    const old = { ...DEFAULT_DATA, setupDone: true, wizardStep: 5, profile: profile({ major: "Business Administration", concentrations: ["Finance"] }) };
    const cleaned = cleanLoadedData(old);
    expect(cleaned.profile.major).toBe("");
    expect(cleaned.profile.concentrations).toEqual([]);
    expect(cleaned.setupDone).toBe(false);
    expect(cleaned.wizardStep).toBe(2);
  });

  test("current data is left alone; unknown or non-business minors are dropped", () => {
    const ok = { ...DEFAULT_DATA, setupDone: true, profile: profile({ major: "MAJ_BUAD", concentrations: ["CON_FINC"] }) };
    expect(cleanLoadedData(ok)).toBe(ok);
    const withMinors = { ...ok, profile: { ...ok.profile, minors: ["MIN_ECON", "MIN_HRM", "Spanish"] } };
    expect(cleanLoadedData(withMinors).profile.minors).toEqual(["MIN_ECON"]);
    expect(cleanLoadedData(withMinors).setupDone).toBe(true);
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
