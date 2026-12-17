// Data types for the app. Since the real-gonzaga-data branch, the catalog types (courses,
// programs, requirements, sections) mirror the CSV files in data/gonzaga_business_data;
// that folder's README.md explains every column.

// ---------- Small building blocks ----------

/** A clock time written the way the spec writes it, always with AM or PM, e.g. "8:00 AM", "12:05 PM". */
export type TimeText = `${number}:${number}${number} ${"AM" | "PM"}`;

/** One day letter, as on a university schedule: R is Thursday, S is Saturday, U is Sunday. */
export type DayLetter = "M" | "T" | "W" | "R" | "F" | "S" | "U";

/** Days written together the way the schedule does, e.g. "MWF", "TR", "W". */
export type Days = string;

/** A term such as "Spring 2027". Fall and spring only. */
export type Term = `${"Spring" | "Fall"} ${number}`;

export type Year = "First-year" | "Sophomore" | "Junior" | "Senior";

// ---------- Student ----------

export interface StudentProfile {
  year: Year | "";
  graduationTerm: Term | "";
  /** A program_id from programs.csv: "MAJ_BUAD" or "MAJ_ACCT". Empty until chosen. */
  major: string;
  /** program_ids of concentrations, in the order picked (International Business must come second). */
  concentrations: string[];
  /** program_ids of minors. */
  minors: string[];
}

/** Course codes the student has already taken, e.g. ["ACCT 260", "BMIS 331"]. */
export type TakenCourses = string[];

// ---------- Catalog: courses.csv ----------

export interface Course {
  code: string; // e.g. "BFIN 322"
  subject: string; // "BFIN"
  number: string; // "322", "429A", "1000"
  title: string;
  /** The catalog's display value, e.g. "3" or "1-3". */
  creditsText: string;
  creditsMin: number;
  creditsMax: number;
  level: "undergraduate" | "graduate";
  /** The catalog's text, e.g. "BFIN 320 with a minimum grade of C". "See Zagweb" means unknown. */
  prerequisites: string;
  corequisites: string;
  termsOffered: string;
  /** Zagweb attributes such as "BU-International". */
  attributes: string[];
  /** legacy = an old business course no longer in the catalog, kept so students can check it off. */
  status: "active" | "legacy";
  replacedBy: string;
  businessSchool: boolean;
  notes: string;
}

/** course_equivalents.csv: `code` counts as `countsAs` (and the other way round). */
export interface Equivalent {
  code: string;
  countsAs: string;
  source: string;
  note: string;
}

// ---------- Catalog: programs.csv, requirements.csv, rules.csv ----------

export type ProgramType = "degree_core" | "major" | "concentration" | "minor";

export interface Program {
  id: string; // e.g. "CON_FINC"
  name: string;
  type: ProgramType;
  parentId: string;
  creditsRequired: string; // display value, e.g. "15" or "18-21"
  availableTo: string;
  secondConcentrationOnly: boolean;
  catalogUrl: string;
  /** verify_status = VERIFY in programs.csv. Loaded, but not shown in the app. */
  verify: boolean;
  notes: string;
}

/** ALL: take every option. CHOOSE_N: take chooseCount. CHOOSE_CREDITS: reach the credits. TEXT: shown only. */
export type RuleType = "ALL" | "CHOOSE_N" | "CHOOSE_CREDITS" | "TEXT";

export type MatchType = "COURSE" | "COURSE_SET" | "RANGE" | "UPPER_DIV_SUBJECT" | "ATTRIBUTE" | "TEXT";

/** One row of requirements.csv: one way to meet a requirement group. */
export interface RequirementOption {
  /** The `option` column as written, e.g. "BMIS 301", "ENVS 103 + ENVS 103L", "ECON 300+". */
  text: string;
  matchType: MatchType;
  /** The course codes named, for COURSE (one) and COURSE_SET (several). Empty otherwise. */
  codes: string[];
  note: string;
}

/** Rows with the same program_id + group_id, put together. */
export interface RequirementGroup {
  programId: string;
  groupId: string;
  label: string;
  rule: RuleType;
  /** For CHOOSE_N. */
  chooseCount: number | null;
  /** For CHOOSE_CREDITS: "3" is {3, 3}; "0-6" is {0, 6}. */
  credits: { min: number; max: number } | null;
  options: RequirementOption[];
}

export interface ProgramRule {
  id: string; // "R1"
  /** A program_id, or "ALL_MINORS". */
  appliesTo: string;
  text: string;
  /** info = shown only; check = the app checks it where it can. */
  type: "info" | "check";
}

// ---------- Catalog: sections_spring2027.csv ----------

/** One meeting time of a section. A section with two rows (same CRN) has two meetings. */
export interface Meeting {
  days: Days; // e.g. "MWF"
  startTime: TimeText;
  endTime: TimeText;
  location: string;
}

/** One section (one CRN). */
export interface Section {
  courseCode: string; // e.g. "BFIN 322"
  sectionId: string; // e.g. "01"
  crn: string;
  title: string;
  credits: number;
  campus: string; // "Main", "Florence", ...
  level: "undergraduate" | "graduate";
  scheduleType: string; // "Lecture", "Lab", "Internship", ...
  instructor: string;
  /** Empty for a section with no set days or times (online, internship); it never conflicts. */
  meetings: Meeting[];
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
  /** Show Florence sections instead of main campus ones. */
  studyingInFlorence: boolean;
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
