// Data types for v1, taken from the "Data" section of specs/v1-spec.md.
// Field names match the spec so the code and the spec are easy to compare.

// ---------- Small building blocks ----------

/** A clock time written the way the spec writes it, always with AM or PM, e.g. "8:00 AM", "12:05 PM". */
export type TimeText = `${number}:${number}${number} ${"AM" | "PM"}`;

/** One weekday letter. R is Thursday, as on a university schedule. */
export type DayLetter = "M" | "T" | "W" | "R" | "F";

/** Weekdays written together the way the spec does, e.g. "MWF", "TR", "W". */
export type Days = string;

/** A term such as "Spring 2027". Fall and spring only. */
export type Term = `${"Spring" | "Fall"} ${number}`;

export type Year = "First-year" | "Sophomore" | "Junior" | "Senior";

// ---------- Student and program ----------

export interface StudentProfile {
  year: Year | "";
  graduationTerm: Term | "";
  major: string;
  concentrations: string[];
  minors: string[];
}

export type RequirementGroup =
  | "university core"
  | "business core"
  | "finance"
  | "business analytics";

/**
 * course:    one specific course, e.g. BFIN 322
 * chooseOne: any one course from courseCodes counts, e.g. MATH 114, 148, or 157
 * category:  a core category such as Core History, checked off as one box (no course codes)
 */
export type RequirementType = "course" | "chooseOne" | "category";

export interface Requirement {
  id: string;
  label: string;
  group: RequirementGroup;
  type: RequirementType;
  courseCodes: string[];
  credits: number;
}

/** The ids of the requirements the student checked as taken. */
export type TakenRequirements = string[];

// ---------- Courses and sections ----------

export interface Course {
  code: string; // e.g. "BFIN 322"
  title: string;
  credits: number;
}

export interface Section {
  courseCode: string; // e.g. "BFIN 322"
  sectionId: string; // e.g. "01"
  days: Days; // e.g. "MWF"
  startTime: TimeText;
  endTime: TimeText;
}

// ---------- Time limits and next term ----------

/** hard = "Never" (no schedule may break it); soft = "Prefer" (only affects ranking). */
export type LimitKind = "hard" | "soft";

export interface TimeLimit {
  id: string; // added so one limit can be removed from a list
  kind: LimitKind;
  days: Days;
  startTime: TimeText;
  endTime: TimeText;
  label: string; // e.g. "No classes before 9:00 AM"
}

export interface NextTermPlan {
  creditTarget: number;
  pickedCourseCodes: string[];
}

// ---------- Schedules ----------

/** A soft preference this schedule misses, and the sections that cause it. */
export interface MissedPreference {
  limit: TimeLimit;
  sections: Section[];
}

/** A course whose only section breaks a hard limit; it is still included, marked "* Only section offered". */
export interface OnlySectionException {
  section: Section;
  limit: TimeLimit;
}

export interface Schedule {
  sections: Section[]; // one per picked course
  preferencesMet: number;
  missedPreferences: MissedPreference[];
  onlySectionExceptions: OnlySectionException[];
}

/** Saved schedules, including any section swaps the student made. */
export type FavoriteSchedules = Schedule[];
