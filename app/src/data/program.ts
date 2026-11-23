// The one sample program in v1: Business Administration with the Finance and
// Business Analytics concentrations. Copied from "Sample program" in specs/v1-spec.md.
//
// Assumptions (the spec doesn't say): every requirement is worth 3 credits, and
// "First Year Seminar 193" uses the course code "FYS 193".
import type { Requirement, RequirementGroup } from "@/lib/types";

export const SUPPORTED_MAJOR = "Business Administration";

/** Choices in the setup wizard (from Mockup 1). Only the sample program has requirement data. */
export const MAJORS = ["Business Administration", "Accounting", "Economics", "Computer Science"];
/** Concentrations offered for Business Administration. Marketing has no data yet. */
export const BA_CONCENTRATIONS = ["Finance", "Business Analytics", "Marketing"];
/** Minors offered. None have requirement data in v1. */
export const MINORS = ["Economics", "Spanish"];

/** Concentrations the sample program supports, and the requirement group each one adds. */
export const CONCENTRATION_GROUPS: Record<string, RequirementGroup> = {
  Finance: "finance",
  "Business Analytics": "business analytics",
};

const CREDITS = 3;

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/** One specific course. The label is the code plus a name when the spec gives one, e.g. "PHIL 101 Reasoning". */
function course(group: RequirementGroup, code: string, name = ""): Requirement {
  return {
    id: slug(code),
    label: name ? `${code} ${name}` : code,
    group,
    type: "course",
    courseCodes: [code],
    credits: CREDITS,
  };
}

/** Any one of several courses counts, e.g. MATH 114, 148, or 157. */
function chooseOne(group: RequirementGroup, id: string, label: string, codes: string[]): Requirement {
  return { id, label, group, type: "chooseOne", courseCodes: codes, credits: CREDITS };
}

/** A core category checked off as one box, e.g. Core History. */
function category(label: string): Requirement {
  return { id: slug(label), label, group: "university core", type: "category", courseCodes: [], credits: CREDITS };
}

export const REQUIREMENTS: Requirement[] = [
  // University core: 6 courses
  course("university core", "ENGL 101"),
  course("university core", "PHIL 101", "Reasoning"),
  course("university core", "COMM 100"),
  { ...course("university core", "FYS 193"), label: "First Year Seminar 193" },
  course("university core", "PHIL 201", "Human Nature"),
  course("university core", "PHIL 301", "Ethics"),
  // University core: 9 categories
  category("Core Scientific Inquiry"),
  category("Core Math"),
  category("Core Christianity & Catholic"),
  category("Core World Religion"),
  category("Core Integration Seminar"),
  category("Core Social & Behavioral Science"),
  category("Core Literature"),
  category("Core History"),
  category("Core Fine Art"),

  // Business core: 13 courses + 2 choose-one groups
  ...["BUSN 111", "ACCT 260", "ACCT 261", "ECON 201", "ECON 202", "BMIS 235", "BUSN 283", "BFIN 320", "MGMT 350", "MKTG 310", "OPER 340", "BUSN 480", "BUSN 481"].map(
    (code) => course("business core", code),
  ),
  chooseOne("business core", "business-math", "Choose one: MATH 114, MATH 148, or MATH 157", ["MATH 114", "MATH 148", "MATH 157"]),
  chooseOne("business core", "busn-230-or-math-321", "Choose one: BUSN 230 or MATH 321", ["BUSN 230", "MATH 321"]),

  // Finance concentration: 4 courses + 1 elective
  ...["BFIN 322", "BFIN 367", "BFIN 422", "BFIN 423"].map((code) => course("finance", code)),
  chooseOne("finance", "finance-elective", "Finance elective", [
    "BFIN 324",
    "BFIN 325",
    "BFIN 327",
    "BFIN 424",
    "BFIN 426",
    "BFIN 429A",
    "BFIN 429B",
    "BFIN 429C",
  ]),

  // Business Analytics concentration: 5 courses
  ...["BMIS 301", "BMIS 302", "BMIS 342", "ECON 355", "BMIS 445"].map((code) => course("business analytics", code)),
];
