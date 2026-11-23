// Example values from specs/v1-spec.md, written with the types in types.ts.
// `npm run typecheck` proves the types fit the spec; `npm test` runs the checks below.
import { expect, test } from "vitest";
import type {
  Course,
  FavoriteSchedules,
  NextTermPlan,
  Requirement,
  Schedule,
  Section,
  StudentProfile,
  TimeLimit,
  TimeText,
} from "./types";

const profile: StudentProfile = {
  year: "Junior",
  graduationTerm: "Spring 2028",
  major: "Business Administration",
  concentrations: ["Finance", "Business Analytics"],
  minors: [],
};

const mathChoice: Requirement = {
  id: "busn-math",
  label: "Business math",
  group: "business core",
  type: "chooseOne",
  courseCodes: ["MATH 114", "MATH 148", "MATH 157"],
  credits: 3,
};

const coreHistory: Requirement = {
  id: "core-history",
  label: "Core History",
  group: "university core",
  type: "category",
  courseCodes: [],
  credits: 3,
};

const course: Course = { code: "ECON 355", title: "Regression Analysis", credits: 3 };

const section: Section = {
  courseCode: "ECON 355",
  sectionId: "02",
  days: "TR",
  startTime: "10:50 AM",
  endTime: "12:05 PM",
};

const practicum: Section = {
  courseCode: "BMIS 445",
  sectionId: "01",
  days: "W",
  startTime: "6:00 PM",
  endTime: "8:30 PM",
};

const finishBy530: TimeLimit = {
  id: "pref-1",
  kind: "soft",
  days: "MTWRF",
  startTime: "5:30 PM",
  endTime: "11:59 PM",
  label: "Prefer to finish by 5:30 PM",
};

const plan: NextTermPlan = { creditTarget: 15, pickedCourseCodes: ["ECON 355", "BMIS 445"] };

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
  expect(mathChoice.courseCodes).toContain("MATH 148");
  expect(coreHistory.courseCodes).toEqual([]);
  expect(course.credits).toBe(3);
  expect(plan.pickedCourseCodes).toHaveLength(2);
  expect(favorites[0].missedPreferences[0].limit.label).toBe("Prefer to finish by 5:30 PM");
  expect([noAmPm, summer]).toHaveLength(2);
});
