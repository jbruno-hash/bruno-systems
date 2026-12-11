// Loading and saving the student's data in Supabase (tables in architecture/schema.sql, plus the
// ones added by architecture/migrations/001_real_gonzaga_data.sql). Row level security (architecture/policies.sql)
// makes every query see only the signed-in user's rows; the user_id filters here just make that clear.
import { getSupabase } from "@/lib/supabase";
import { NEXT_TERM } from "@/lib/terms";
import { type AppData, DEFAULT_DATA } from "./appData";
import * as map from "./dbMapping";

/** What's loaded from the database. Hand-added courses stay in the browser (see store.ts). */
export type RemoteData = Omit<AppData, "version" | "manualCourses">;

/** Saving and loading, so tests can use a pretend database instead of Supabase. */
export interface Backend {
  load(userId: string): Promise<RemoteData>;
  save(userId: string, prev: AppData, next: AppData): Promise<void>;
  clear(userId: string): Promise<void>;
}

interface Result<T> {
  data: T | null;
  error: { message: string } | null;
}

/** Turns a Supabase error into a thrown error that says what we were doing. Returns the data, which may be null. */
function check<T>(result: Result<T>, doing: string): T | null {
  if (result.error) throw new Error(`Couldn't ${doing}: ${result.error.message}`);
  return result.data;
}

/** For queries that return a list: no rows is an empty list. */
function rows<T>(result: Result<T[]>, doing: string): T[] {
  return check(result, doing) ?? [];
}

/** For queries that must return exactly one row, like an insert followed by .select().single(). */
function one<T>(result: Result<T>, doing: string): T {
  const data = check(result, doing);
  if (data === null) throw new Error(`Couldn't ${doing}: nothing came back.`);
  return data;
}

async function load(userId: string): Promise<RemoteData> {
  const db = getSupabase();
  const [profile, programs, taken, plan, planned, limits, favorites, favoriteCrns] = await Promise.all([
    db.from("student_profile").select("year, graduation_term, major, setup_step, setup_done").eq("user_id", userId).maybeSingle(),
    db.from("student_program").select("kind, name").eq("user_id", userId).order("created_at"),
    db.from("taken_course").select("course_code").eq("user_id", userId).order("created_at"),
    db.from("next_term_plan").select("credit_target, studying_in_florence").eq("user_id", userId).maybeSingle(),
    db.from("planned_course_code").select("course_code").eq("user_id", userId).order("created_at"),
    db.from("time_limit").select("kind, days, start_time, end_time, label").eq("user_id", userId).order("created_at"),
    db.from("favorite_schedule").select("id").eq("user_id", userId).order("created_at"),
    db.from("favorite_schedule_crn").select("favorite_schedule_id, crn").eq("user_id", userId).order("created_at"),
  ]);

  const limitList = rows<map.LimitRow>(limits, "read your time limits").map(map.limitFromRow);
  const nextPlan = map.planFromRows(
    check<map.PlanRow>(plan, "read your plan"),
    rows<{ course_code: string }>(planned, "read your picked courses"),
    DEFAULT_DATA.plan,
  );
  return {
    ...map.profileFromRows(check<map.ProfileRow>(profile, "read your profile"), rows<map.ProgramRow>(programs, "read your programs")),
    taken: map.takenFromRows(rows<map.TakenRow>(taken, "read your checklist")),
    plan: nextPlan,
    limits: limitList,
    favorites: map.favoritesFromRows(
      rows<map.FavoriteRow>(favorites, "read your favorites"),
      rows<map.FavoriteCrnRow>(favoriteCrns, "read your favorites"),
      limitList,
      nextPlan.studyingInFlorence,
    ),
  };
}

const changed = <T>(prev: AppData, next: AppData, pick: (d: AppData) => T) => JSON.stringify(pick(prev)) !== JSON.stringify(pick(next));

/**
 * Saves only the parts that changed. A list (checklist, limits, favorites, ...) is saved by
 * deleting the user's old rows and inserting the new list.
 */
async function save(userId: string, prev: AppData, next: AppData): Promise<void> {
  const db = getSupabase();

  if (changed(prev, next, (d) => [d.profile.year, d.profile.graduationTerm, d.profile.major, d.wizardStep, d.setupDone])) {
    check(
      await db.from("student_profile").upsert({ user_id: userId, ...map.profileToRow(next) }, { onConflict: "user_id" }),
      "save your profile",
    );
  }

  if (changed(prev, next, (d) => [d.profile.concentrations, d.profile.minors])) {
    check(await db.from("student_program").delete().eq("user_id", userId), "save your programs");
    const rows = map.programsToRows(next).map((r) => ({ user_id: userId, ...r }));
    if (rows.length) check(await db.from("student_program").insert(rows), "save your programs");
  }

  if (changed(prev, next, (d) => d.taken)) {
    check(await db.from("taken_course").delete().eq("user_id", userId), "save your checklist");
    const rows = map.takenToRows(next.taken).map((r) => ({ user_id: userId, ...r }));
    if (rows.length) check(await db.from("taken_course").insert(rows), "save your checklist");
  }

  if (changed(prev, next, (d) => d.plan)) {
    const plan: { id: string } = one(
      await db
        .from("next_term_plan")
        .upsert({ user_id: userId, term: NEXT_TERM, ...map.planToRow(next.plan) }, { onConflict: "user_id" })
        .select("id")
        .single(),
      "save your plan",
    );
    check(await db.from("planned_course_code").delete().eq("user_id", userId), "save your picked courses");
    const rows = map.plannedToRows(next.plan).map((r) => ({ user_id: userId, plan_id: plan.id, ...r }));
    if (rows.length) check(await db.from("planned_course_code").insert(rows), "save your picked courses");
  }

  if (changed(prev, next, (d) => d.limits)) {
    check(await db.from("time_limit").delete().eq("user_id", userId), "save your time limits");
    const rows = next.limits.map((l) => ({ user_id: userId, ...map.limitToRow(l) }));
    if (rows.length) check(await db.from("time_limit").insert(rows), "save your time limits");
  }

  if (changed(prev, next, (d) => d.favorites.map((f) => f.sections))) {
    // Deleting a favorite_schedule also deletes its favorite_schedule_crn rows (on delete cascade).
    check(await db.from("favorite_schedule").delete().eq("user_id", userId), "save your favorites");
    for (const schedule of next.favorites) {
      const favorite: { id: string } = one(
        await db
          .from("favorite_schedule")
          .insert({ user_id: userId, name: map.favoriteName(schedule), term: NEXT_TERM })
          .select("id")
          .single(),
        "save your favorites",
      );
      const rows = map.favoriteCrns(schedule).map((crn) => ({ user_id: userId, favorite_schedule_id: favorite.id, crn }));
      if (rows.length) check(await db.from("favorite_schedule_crn").insert(rows), "save your favorites");
    }
  }
}

/** "Start over": deletes everything the student entered. */
async function clear(userId: string): Promise<void> {
  const db = getSupabase();
  // Deleting the plan and favorites also deletes their planned_course_code and favorite_schedule_crn rows.
  for (const table of ["student_profile", "student_program", "taken_course", "next_term_plan", "time_limit", "favorite_schedule"]) {
    check(await db.from(table).delete().eq("user_id", userId), "start over");
  }
}

export const supabaseBackend: Backend = { load, save, clear };
