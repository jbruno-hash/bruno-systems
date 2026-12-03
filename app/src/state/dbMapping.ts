// Converting between the app's data (src/lib/types.ts) and rows in the Supabase tables
// (architecture/schema.sql). No network calls here, so every conversion can be tested directly.
//
// The app still reads the course catalog, sections, and requirements from its built-in files
// (src/data). Each user also gets a copy of that catalog in the database (decision 2 in
// architecture/erd.md), because saved rows such as taken_requirement and favorite_schedule_section
// point at catalog rows by uuid. These functions translate between the two.
import { REQUIREMENTS } from "@/data/program";
import { SECTIONS, SECTIONS_DATA_AS_OF, findCourse, sectionName } from "@/data/sections";
import { favoriteLabel } from "@/lib/favorites";
import { fromTimeInput, makeLimit, toTimeInput } from "@/lib/limits";
import { KNOWN_COURSE_CODES } from "@/lib/manualCourses";
import { creditsFor } from "@/lib/nextTerm";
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

// ---------- The catalog each user gets a copy of ----------

export interface CatalogCourse {
  code: string;
  title: string;
  credits: number;
}

/** Every course the app knows: the Spring 2027 courses plus every course a requirement lists. */
export function catalogCourses(): CatalogCourse[] {
  return [...KNOWN_COURSE_CODES].sort().map((code) => ({
    code,
    title: findCourse(code)?.title ?? code, // courses without sample sections have no title in the data
    credits: creditsFor(code),
  }));
}

export interface CatalogSection {
  course_code: string;
  section_code: string;
  days: string;
  start_time: string;
  end_time: string;
  data_as_of: string;
}

export function catalogSections(): CatalogSection[] {
  return SECTIONS.map((s) => ({
    course_code: s.courseCode,
    section_code: s.sectionId,
    days: s.days,
    start_time: toDbTime(s.startTime),
    end_time: toDbTime(s.endTime),
    data_as_of: SECTIONS_DATA_AS_OF,
  }));
}

export interface CatalogRequirement {
  key: string;
  label: string;
  group_name: string;
  type: string;
  credits: number | null;
}

/** Course-type requirements leave credits empty; the course has them (decision 5). */
export function catalogRequirements(): CatalogRequirement[] {
  return REQUIREMENTS.map((r) => ({
    key: r.id,
    label: r.label,
    group_name: r.group,
    type: r.type,
    credits: r.type === "course" ? null : r.credits,
  }));
}

/** Which courses meet which requirement, as (requirement key, course code) pairs. */
export function catalogLinks(): { key: string; code: string }[] {
  return REQUIREMENTS.flatMap((r) => r.courseCodes.map((code) => ({ key: r.id, code })));
}

// ---------- Looking up a user's catalog rows by uuid ----------

export interface CatalogIds {
  courseIdByCode: Map<string, string>;
  courseCodeById: Map<string, string>;
  requirementIdByKey: Map<string, string>;
  requirementKeyById: Map<string, string>;
  /** "BFIN 322-01" -> section uuid */
  sectionIdByName: Map<string, string>;
  sectionNameById: Map<string, string>;
}

export function buildCatalogIds(
  courses: { id: string; code: string }[],
  requirements: { id: string; key: string }[],
  sections: { id: string; course_id: string; section_code: string }[],
): CatalogIds {
  const courseCodeById = new Map(courses.map((c) => [c.id, c.code]));
  const sectionNameById = new Map<string, string>();
  for (const s of sections) {
    const code = courseCodeById.get(s.course_id);
    if (code) sectionNameById.set(s.id, `${code}-${s.section_code}`);
  }
  return {
    courseIdByCode: new Map(courses.map((c) => [c.code, c.id])),
    courseCodeById,
    requirementIdByKey: new Map(requirements.map((r) => [r.key, r.id])),
    requirementKeyById: new Map(requirements.map((r) => [r.id, r.key])),
    sectionIdByName: new Map([...sectionNameById].map(([id, name]) => [name, id])),
    sectionNameById,
  };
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

// ---------- Taken requirements ----------

export interface TakenRow {
  requirement_id: string;
  course_id: string | null;
}

/**
 * The app saves "bfin-322" for a course or category and "business-math:MATH 148" for one option
 * of a choose-one. Ids the user's catalog doesn't have are skipped.
 */
export function takenToRows(taken: string[], ids: CatalogIds): TakenRow[] {
  const rows: TakenRow[] = [];
  for (const id of taken) {
    const [key, code] = id.split(":");
    const requirementId = ids.requirementIdByKey.get(key);
    const courseId = code === undefined ? null : ids.courseIdByCode.get(code);
    if (requirementId && courseId !== undefined) rows.push({ requirement_id: requirementId, course_id: courseId });
  }
  return rows;
}

export function takenFromRows(rows: TakenRow[], ids: CatalogIds): string[] {
  const taken: string[] = [];
  for (const row of rows) {
    const key = ids.requirementKeyById.get(row.requirement_id);
    if (!key) continue;
    if (row.course_id === null) {
      taken.push(key);
    } else {
      const code = ids.courseCodeById.get(row.course_id);
      if (code) taken.push(`${key}:${code}`);
    }
  }
  return taken;
}

// ---------- Next term plan ----------

export function plannedToRows(plan: NextTermPlan, ids: CatalogIds): { course_id: string }[] {
  return plan.pickedCourseCodes.flatMap((code) => {
    const courseId = ids.courseIdByCode.get(code);
    return courseId ? [{ course_id: courseId }] : [];
  });
}

/** No plan row yet means the defaults (15 credits, nothing picked). */
export function planFromRows(row: { credit_target: number } | null, planned: { course_id: string }[], ids: CatalogIds, defaults: NextTermPlan): NextTermPlan {
  return {
    creditTarget: row?.credit_target ?? defaults.creditTarget,
    pickedCourseCodes: planned.flatMap((p) => {
      const code = ids.courseCodeById.get(p.course_id);
      return code ? [code] : [];
    }),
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

export interface FavoriteSectionRow {
  favorite_schedule_id: string;
  section_id: string;
}

/** The name saved with a favorite, e.g. "BFIN 322-02 · ECON 355-02". */
export function favoriteName(schedule: Schedule): string {
  return favoriteLabel(schedule);
}

export function favoriteSectionIds(schedule: Schedule, ids: CatalogIds): string[] {
  return schedule.sections.flatMap((s) => {
    const id = ids.sectionIdByName.get(sectionName(s));
    return id ? [id] : [];
  });
}

/**
 * Rebuilds each favorite from its saved sections. The preference results are worked out again
 * from the current limits, the same way the results screen does. A favorite whose sections are
 * all unknown is dropped instead of breaking the results screen.
 */
export function favoritesFromRows(favorites: FavoriteRow[], links: FavoriteSectionRow[], ids: CatalogIds, limits: TimeLimit[]): Schedule[] {
  const byName = new Map(SECTIONS.map((s) => [sectionName(s), s]));
  const schedules: Schedule[] = [];
  for (const favorite of favorites) {
    const sections: Section[] = [];
    for (const link of links) {
      if (link.favorite_schedule_id !== favorite.id) continue;
      const name = ids.sectionNameById.get(link.section_id);
      const section = name ? byName.get(name) : undefined;
      if (section) sections.push(section);
    }
    if (sections.length > 0) schedules.push(toSchedule(sections, limits));
  }
  return schedules;
}
