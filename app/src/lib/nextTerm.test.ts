// Picking next term's courses (S3-1 to S3-5), on the small sample catalog.
import { describe, expect, test } from "vitest";
import { DEFAULT_DATA } from "@/state/appData";
import {
  ADDED_GROUP_KEY,
  creditText,
  creditsFor,
  neededCourseCodes,
  notOffered,
  pickGroups,
  setPicked,
  totalCredits,
} from "./nextTerm";
import type { StudentProfile } from "./types";

const sample: StudentProfile = {
  year: "Junior",
  graduationTerm: "Spring 2028",
  major: "MAJ_BUAD",
  concentrations: ["CON_FINC", "CON_BUAN"],
  minors: [],
};

describe("credits (S3-2)", () => {
  test("from the section when offered, else from the catalog", () => {
    expect(creditsFor("BFIN 322")).toBe(3);
    expect(creditsFor("MATH 114")).toBe(3); // no sample sections
    expect(totalCredits(["BFIN 322", "ECON 355", "BMIS 445"])).toBe(9);
  });

  test("reads like the spec's example", () => {
    expect(creditText(12, 15)).toBe("12 of 15 credits");
  });
});

describe("pickGroups (S3-1)", () => {
  test("one block per open requirement group with something to pick, with its rule", () => {
    const groups = pickGroups(sample, [], []);
    expect(groups.map((g) => g.title)).toEqual([
      "Business core (BBA) · Math",
      "Business core (BBA) · Upper-division business core",
      "Finance concentration · Required",
      "Finance concentration · Finance elective",
      "Business Analytics concentration · Required",
    ]);
    expect(groups[0]).toMatchObject({ rule: "Choose 1 of · 1 left", codes: ["MATH 114", "MATH 157"], pickOne: true });
  });

  test("taken courses aren't listed, and complete groups disappear", () => {
    const codes = neededCourseCodes(sample, ["MATH 114", "BFIN 322"]);
    expect(codes).not.toContain("BFIN 322");
    expect(codes).not.toContain("MATH 157"); // Math is complete
    expect(codes).toContain("BFIN 367");
  });

  test("an attribute option only lists courses offered next term", () => {
    // MGMT 355 has the BU-International attribute but no sample sections
    expect(pickGroups(sample, [], []).find((g) => g.title.includes("International"))).toBeUndefined();
  });

  test("courses added by hand are listed once, under Added by you", () => {
    const groups = pickGroups(sample, [], ["BFIN 322", "MGMT 355"]);
    const added = groups.find((g) => g.key === ADDED_GROUP_KEY)!;
    expect(added.codes).toEqual(["MGMT 355"]); // BFIN 322 is already listed under Finance
  });
});

describe("setPicked", () => {
  const plan = DEFAULT_DATA.plan;

  test("picks and unpicks", () => {
    const picked = setPicked(plan, "BFIN 322", true);
    expect(picked.pickedCourseCodes).toEqual(["BFIN 322"]);
    expect(setPicked(picked, "BFIN 322", false).pickedCourseCodes).toEqual([]);
  });

  test("in a group that needs one more course, picking one replaces the other", () => {
    const one = setPicked(plan, "BFIN 324", true, ["BFIN 324", "BFIN 426"]);
    expect(setPicked(one, "BFIN 426", true, ["BFIN 324", "BFIN 426"]).pickedCourseCodes).toEqual(["BFIN 426"]);
  });
});

describe("notOffered (S3-5)", () => {
  test("finds picked courses without Spring 2027 sections", () => {
    expect(notOffered(["BFIN 322", "BFIN 426", "MATH 114"])).toEqual(["BFIN 426", "MATH 114"]);
  });

  test("with the Florence option, main campus sections don't count", () => {
    expect(notOffered(["BFIN 322"], true)).toEqual(["BFIN 322"]);
  });
});
