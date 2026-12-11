// The requirements engine on the small sample catalog (src/test/sampleCatalog.ts).
// Tests against the real Gonzaga data are in realData.test.ts.
import { describe, expect, test } from "vitest";
import { getCatalog } from "@/data/catalog";
import { DEFAULT_DATA } from "@/state/appData";
import {
  evaluate,
  leftText,
  optionText,
  patternMatches,
  programIdsFor,
  progressFor,
  ruleText,
  tooManyPerTerm,
} from "./requirements";
import type { RequirementGroup, RequirementOption, StudentProfile } from "./types";

const profile = (changes: Partial<StudentProfile>): StudentProfile => ({ ...DEFAULT_DATA.profile, ...changes });
const financeAndAnalytics = profile({
  year: "Junior",
  graduationTerm: "Spring 2028",
  major: "MAJ_BUAD",
  concentrations: ["CON_FINC", "CON_BUAN"],
});

const group = (programId: string, groupId: string, taken: string[], p = financeAndAnalytics) =>
  evaluate(p, taken)
    .find((r) => r.program.id === programId)!
    .groups.find((g) => g.group.groupId === groupId)!;

const option = (text: string, matchType: RequirementOption["matchType"]): RequirementOption => ({ text, matchType, codes: [], note: "" });

describe("programIdsFor (S1-1)", () => {
  test("BBA core + the major + each concentration + each minor, in that order", () => {
    expect(programIdsFor({ ...financeAndAnalytics, minors: ["MIN_ECON"] })).toEqual(["BBA_CORE", "MAJ_BUAD", "CON_FINC", "CON_BUAN", "MIN_ECON"]);
  });

  test("Accounting is BBA core + Accounting", () => {
    expect(programIdsFor(profile({ major: "MAJ_ACCT" }))).toEqual(["BBA_CORE", "MAJ_ACCT"]);
  });

  test("no major (or one from before the real data) means no requirements", () => {
    expect(programIdsFor(profile({}))).toEqual([]);
    expect(programIdsFor(profile({ major: "Business Administration" }))).toEqual([]);
  });
});

describe("rules in plain words", () => {
  const g = (rule: RequirementGroup["rule"], extra: Partial<RequirementGroup> = {}): RequirementGroup => ({
    programId: "X",
    groupId: "x",
    label: "X",
    rule,
    chooseCount: null,
    credits: null,
    options: [],
    ...extra,
  });

  test("Take all, Choose N of, N credits from", () => {
    expect(ruleText(g("ALL"))).toBe("Take all");
    expect(ruleText(g("CHOOSE_N", { chooseCount: 2 }))).toBe("Choose 2 of");
    expect(ruleText(g("CHOOSE_CREDITS", { credits: { min: 3, max: 3 } }))).toBe("3 credits from");
    expect(ruleText(g("CHOOSE_CREDITS", { credits: { min: 0, max: 6 } }))).toBe("Up to 6 credits from");
    expect(ruleText(g("TEXT"))).toBe("Check with your advisor");
  });

  test("range, subject and attribute options", () => {
    expect(optionText(option("ECON 320-340", "RANGE"))).toBe("Any ECON course numbered 320–340");
    expect(optionText(option("ECON 300+", "UPPER_DIV_SUBJECT"))).toBe("Any ECON course numbered 300 or above");
    expect(optionText(option("BU-International", "ATTRIBUTE"))).toBe("Any course with the BU-International attribute");
  });
});

describe("matching (each match_type)", () => {
  const course = (code: string) => getCatalog().courseByCode.get(code)!;

  test("RANGE matches the subject and number range, including numbers with a letter", () => {
    const range = option("BFIN 320-330", "RANGE");
    expect(patternMatches(range, course("BFIN 322"))).toBe(true);
    expect(patternMatches(range, course("BFIN 367"))).toBe(false);
    expect(patternMatches(range, course("BMIS 301"))).toBe(false);
    expect(patternMatches(range, { ...course("BFIN 322"), number: "329A" })).toBe(true);
  });

  test("UPPER_DIV_SUBJECT matches the subject at or above the number", () => {
    const upper = option("BFIN 400+", "UPPER_DIV_SUBJECT");
    expect(patternMatches(upper, course("BFIN 422"))).toBe(true);
    expect(patternMatches(upper, course("BFIN 367"))).toBe(false);
  });

  test("ATTRIBUTE matches courses with that Zagweb attribute", () => {
    expect(patternMatches(option("BU-International", "ATTRIBUTE"), course("MGMT 355"))).toBe(true);
    expect(patternMatches(option("BU-International", "ATTRIBUTE"), course("BFIN 322"))).toBe(false);
  });

  test("an ATTRIBUTE group is met by any matching taken course", () => {
    expect(group("MAJ_BUAD", "intl_exp", []).status).toBe("not-started");
    expect(group("MAJ_BUAD", "intl_exp", ["MGMT 355"]).status).toBe("complete");
  });
});

describe("group status", () => {
  test("Take all: not started, partly complete, complete", () => {
    expect(group("CON_FINC", "req", []).status).toBe("not-started");
    expect(group("CON_FINC", "req", ["BFIN 322"]).status).toBe("partial");
    expect(group("CON_FINC", "req", ["BFIN 322", "BFIN 367", "BFIN 422", "BFIN 423"]).status).toBe("complete");
  });

  test("Choose 1 of: any one course completes it (S1-3)", () => {
    expect(group("BBA_CORE", "math", ["MATH 157"]).status).toBe("complete");
    expect(group("BBA_CORE", "math", ["MATH 157"]).counted.map((c) => c.codes)).toEqual([["MATH 157"]]);
  });

  test("credits group: 3 credits from the list", () => {
    const g = group("CON_FINC", "elec", ["BFIN 426"]);
    expect([g.status, g.have, g.needed, g.unit]).toEqual(["complete", 3, 3, "credits"]);
  });

  test("TEXT groups are shown but never auto-checked; Broadening isn't needed with two concentrations (R5)", () => {
    expect(group("MAJ_BUAD", "broad", [], profile({ major: "MAJ_BUAD", concentrations: ["CON_FINC"] })).status).toBe("advisor");
    expect(group("MAJ_BUAD", "broad", []).status).toBe("not-needed");
  });

  test("a legacy course counts through course_equivalents.csv", () => {
    const g = group("CON_BUAN", "req", ["BMIS 331"]);
    expect(g.status).toBe("partial");
    expect(g.counted).toEqual([{ option: expect.objectContaining({ text: "BMIS 301" }), codes: ["BMIS 331"] }]);
  });
});

describe("counting what's left (S1-2, S1-7)", () => {
  test("the count reads like the spec's example", () => {
    expect(leftText(14, 3)).toBe("14 courses left over 3 terms");
    expect(leftText(1, 1)).toBe("1 course left over 1 term");
  });

  test("more than 6 courses a term triggers the warning; exactly 6 doesn't", () => {
    expect(tooManyPerTerm(18, 3)).toBe(false);
    expect(tooManyPerTerm(19, 3)).toBe(true);
    expect(tooManyPerTerm(5, 0)).toBe(false);
  });

  test("progressFor: a junior graduating May 2028 with nothing checked", () => {
    // math 1 + core 2 + international 1 + finance 4 + elective 1 + analytics 5 (Broadening isn't needed)
    const p = progressFor(financeAndAnalytics, []);
    expect([p.left, p.terms, p.text, p.tooMany]).toEqual([14, 3, "14 courses left over 3 terms", false]);
  });

  test("progressFor: checking courses lowers the count", () => {
    expect(progressFor(financeAndAnalytics, ["MATH 114", "OPER 340", "BFIN 322"]).left).toBe(11);
  });

  test("progressFor: graduating next term with 14 left is too many", () => {
    expect(progressFor({ ...financeAndAnalytics, graduationTerm: "Spring 2027" }, []).tooMany).toBe(true);
  });
});
