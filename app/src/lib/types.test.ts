// Example values from specs/v1-spec.md and the real Gonzaga data, written with the types in types.ts.
// `npm run typecheck` proves the types fit the spec; `npm test` runs the checks below.
import { expect, test } from "vitest";
import type {
  Course,
  FavoriteSchedules,
  NextTermPlan,
  RequirementGroup,
  Schedule,
  Section,
  StudentProfile,
  TimeLimit,
  TimeText,
} from "./types";

const profile: StudentProfile = {
  year: "Junior",
  graduationTerm: "Spring 2028",
  major: "MAJ_BUAD",
  concentrations: ["CON_FINC", "CON_BUAN"],
  minors: [],
};

const mathChoice: RequirementGroup = {
  programId: "BBA_CORE",
  groupId: "math",
  label: "Math",
  rule: "CHOOSE_N",
  chooseCount: 1,
  credits: null,
  options: ["MATH 114", "MATH 157", "MATH 148"].map((code) => ({ text: code, matchType: "COURSE", codes: [code], note: "" })),
};

const course: Course = {
  code: "ECON 355",
  subject: "ECON",
  number: "355",
  title: "Regression Analysis",
  creditsText: "3",
  creditsMin: 3,
  creditsMax: 3,
  level: "undergraduate",
  prerequisites: "See Zagweb",
  corequisites: "",
  termsOffered: "",
  attributes: [],
  status: "active",
  replacedBy: "",
  businessSchool: true,
  notes: "",
};

const base = { title: "", credits: 3, campus: "Main", level: "undergraduate", scheduleType: "Lecture", instructor: "Staff" } as const;

const section: Section = {
  ...base,
  courseCode: "ECON 355",
  sectionId: "02",
  crn: "30018",
  meetings: [{ days: "TR", startTime: "10:50 AM", endTime: "12:05 PM", location: "Jepson Center 101" }],
};

/** A section that meets at two different times (same CRN, two rows in the sections file). */
const practicum: Section = {
  ...base,
  courseCode: "BMIS 445",
  sectionId: "01",
  crn: "30019",
  meetings: [
    { days: "W", startTime: "6:00 PM", endTime: "8:30 PM", location: "" },
    { days: "S", startTime: "9:00 AM", endTime: "11:00 AM", location: "" },
  ],
};

const finishBy530: TimeLimit = {
  id: "pref-1",
  kind: "soft",
  days: "MTWRF",
  startTime: "5:30 PM",
  endTime: "11:59 PM",
  label: "Prefer to finish by 5:30 PM",
};

const plan: NextTermPlan = { creditTarget: 15, pickedCourseCodes: ["ECON 355", "BMIS 445"], studyingInFlorence: false };

const schedule: Schedule = {
  sections: [section, practicum],
  preferencesMet: 0,
  missedPreferences: [{ limit: finishBy530, sections: [practicum] }],
  onlySectionExceptions: [],
};

const favorites: FavoriteSchedules = [schedule];

// These two lines must be type errors. If they ever stop being errors, typecheck fails.
// @ts-expect-error times must include AM or PM
const noAmPm: TimeText = "8:00";
// @ts-expect-error only Spring and Fall terms exist
const summer: StudentProfile["graduationTerm"] = "Summer 2027";

test("spec examples fit the types", () => {
  expect(profile.concentrations).toHaveLength(2);
  expect(mathChoice.options.map((o) => o.text)).toContain("MATH 148");
  expect(course.creditsMax).toBe(3);
  expect(practicum.meetings).toHaveLength(2);
  expect(plan.pickedCourseCodes).toHaveLength(2);
  expect(favorites[0].missedPreferences[0].limit.label).toBe("Prefer to finish by 5:30 PM");
  expect([noAmPm, summer]).toHaveLength(2);
});
