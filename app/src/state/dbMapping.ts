// Converting between the app's data (src/lib/types.ts) and rows in the Supabase tables
// (architecture/schema.sql). No network calls here, so every conversion can be tested directly.
//
// Since migration 001 (architecture/migrations), the course catalog lives only in the CSV files
// (src/data/catalog.ts). The database saves the student's choices by course code and CRN:
// taken_course, planned_course_code and favorite_schedule_crn. The older per-user catalog copy
// tables (course, section, requirement, ...) are left in place but no longer used.
import { getCatalog } from "@/data/catalog";
import { favoriteLabel } from "@/lib/favorites";
import { fromTimeInput, makeLimit, toTimeInput } from "@/lib/limits";
import { toSchedule } from "@/lib/scheduler";
import type { LimitKind, NextTermPlan, Schedule, Section, Term, TimeLimit, TimeText, Year } from "@/lib/types";
import type { AppData } from "./appData";

// ---------- Times ----------

/** "8:00 AM" -> "08:00", the way a Postgres time column takes it. */
export function toDbTime(time: TimeText): string {
  return toTimeInput(time);
}

/** "08:00:00" (how Postgres sends a time back) -> "8:00 AM". */
export function fromDbTime(value: string): TimeText {
  const time = fromTimeInput(value.slice(0, 5));
  if (!time) throw new Error(`"${value}" isn't a database time like "08:00:00"`);
  return time;
}

// ---------- Student profile and programs ----------

export interface ProfileRow {
  year: string;
  graduation_term: string;
  major: string;
  setup_step: number;
  setup_done: boolean;
}

export interface ProgramRow {
  kind: "concentration" | "minor";
  name: string;
}

export function profileToRow(data: AppData): ProfileRow {
  return {
    year: data.profile.year,
    graduation_term: data.profile.graduationTerm,
    major: data.profile.major,
    setup_step: Math.min(Math.max(data.wizardStep, 1), 5),
    setup_done: data.setupDone,
  };
}

export function programsToRows(data: AppData): ProgramRow[] {
  return [
    ...data.profile.concentrations.map((name) => ({ kind: "concentration" as const, name })),
    ...data.profile.minors.map((name) => ({ kind: "minor" as const, name })),
  ];
}

/** No profile row yet means a student who just signed up: start at setup step 1. */
export function profileFromRows(row: ProfileRow | null, programs: ProgramRow[]): Pick<AppData, "profile" | "wizardStep" | "setupDone"> {
  return {
    profile: {
      year: (row?.year ?? "") as Year | "",
      graduationTerm: (row?.graduation_term ?? "") as Term | "",
      major: row?.major ?? "",
      concentrations: programs.filter((p) => p.kind === "concentration").map((p) => p.name),
      minors: programs.filter((p) => p.kind === "minor").map((p) => p.name),
    },
    wizardStep: row?.setup_step ?? 1,
    setupDone: row?.setup_done ?? false,
  };
}

// ---------- Taken courses ----------

export interface TakenRow {
  course_code: string;
}

export function takenToRows(taken: string[]): TakenRow[] {
  return [...new Set(taken)].map((course_code) => ({ course_code }));
}

export function takenFromRows(rows: TakenRow[]): string[] {
  return rows.map((r) => r.course_code);
}

// ---------- Next term plan ----------

export interface PlanRow {
  credit_target: number;
  studying_in_florence: boolean;
}

export function planToRow(plan: NextTermPlan): PlanRow {
  return { credit_target: plan.creditTarget, studying_in_florence: plan.studyingInFlorence };
}

export function plannedToRows(plan: NextTermPlan): { course_code: string }[] {
  return [...new Set(plan.pickedCourseCodes)].map((course_code) => ({ course_code }));
}

/** No plan row yet means the defaults (15 credits, nothing picked, main campus). */
export function planFromRows(row: PlanRow | null, planned: { course_code: string }[], defaults: NextTermPlan): NextTermPlan {
  return {
    creditTarget: row?.credit_target ?? defaults.creditTarget,
    pickedCourseCodes: planned.map((p) => p.course_code),
    studyingInFlorence: row?.studying_in_florence ?? defaults.studyingInFlorence,
  };
}

// ---------- Time limits ----------

export interface LimitRow {
  kind: LimitKind;
  days: string;
  start_time: string;
  end_time: string;
  label: string | null;
}

export function limitToRow(limit: TimeLimit): LimitRow {
  return {
    kind: limit.kind,
    days: limit.days,
    start_time: toDbTime(limit.startTime),
    end_time: toDbTime(limit.endTime),
    label: limit.label,
  };
}

/** The app's limit id is built from the limit's contents, so it comes back the same. */
export function limitFromRow(row: LimitRow): TimeLimit {
  const limit = makeLimit(row.kind, row.days, fromDbTime(row.start_time), fromDbTime(row.end_time));
  return row.label ? { ...limit, label: row.label } : limit;
}

// ---------- Favorite schedules ----------

export interface FavoriteRow {
  id: string;
}

export interface FavoriteCrnRow {
  favorite_schedule_id: string;
  crn: string;
}

/** The name saved with a favorite, e.g. "BFIN 322-02 · ECON 355-02". */
export function favoriteName(schedule: Schedule): string {
  return favoriteLabel(schedule);
}

export function favoriteCrns(schedule: Schedule): string[] {
  return schedule.sections.map((s) => s.crn);
}

/**
 * Rebuilds each favorite from its saved CRNs, using the current sections file. The preference
 * results are worked out again from the current limits, the same way the results screen does.
 * A CRN that's no longer in the sections file is skipped; a favorite with none left is dropped.
 */
export function favoritesFromRows(favorites: FavoriteRow[], links: FavoriteCrnRow[], limits: TimeLimit[], florence = false): Schedule[] {
  const { sectionByCrn } = getCatalog();
  const schedules: Schedule[] = [];
  for (const favorite of favorites) {
    const sections: Section[] = links
      .filter((link) => link.favorite_schedule_id === favorite.id)
      .flatMap((link) => sectionByCrn.get(link.crn) ?? []);
    if (sections.length > 0) schedules.push(toSchedule(sections, limits, florence));
  }
  return schedules;
}
