// Everything the app remembers about the student.
// Since Lab 6 it's saved in Supabase (see remote.ts), except the courses added by hand,
// which stay in this browser's localStorage, one list per signed-in user.
import type {
  FavoriteSchedules,
  NextTermPlan,
  StudentProfile,
  TakenCourses,
  TimeLimit,
} from "@/lib/types";

const VERSION = 1;

export interface AppData {
  version: typeof VERSION;
  profile: StudentProfile;
  /** Course codes already taken (the checklist). */
  taken: TakenCourses;
  plan: NextTermPlan;
  limits: TimeLimit[];
  favorites: FavoriteSchedules;
  /** Courses the student added from the course search (e.g. a University Core class). Kept in the browser. */
  manualCourses: string[];
  /** Which setup step the student is on, 1 to 5. */
  wizardStep: number;
  /** True once the student finishes step 5. */
  setupDone: boolean;
}

export const DEFAULT_DATA: AppData = {
  version: VERSION,
  profile: { year: "", graduationTerm: "", major: "", concentrations: [], minors: [] },
  taken: [],
  plan: { creditTarget: 15, pickedCourseCodes: [], studyingInFlorence: false },
  limits: [],
  favorites: [],
  manualCourses: [],
  wizardStep: 1,
  setupDone: false,
};

/** The parts of localStorage the app uses. Lets tests pass in a fake. */
export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** One list per user, so two students sharing a computer don't see each other's list. */
export const manualCoursesKey = (userId: string) => `my-schedule:manual-courses:${userId}`;

/** The user's hand-added courses. An empty list when nothing is saved, the text is damaged, or storage is blocked. */
export function loadManualCourses(storage: StorageLike | undefined, userId: string): string[] {
  try {
    const text = storage?.getItem(manualCoursesKey(userId));
    if (!text) return [];
    const saved: unknown = JSON.parse(text);
    return Array.isArray(saved) ? saved.filter((code): code is string => typeof code === "string") : [];
  } catch {
    return [];
  }
}

/** Returns false (instead of crashing) when the browser blocks storage or it's full. */
export function saveManualCourses(storage: StorageLike | undefined, userId: string, codes: string[]): boolean {
  try {
    if (!storage) return false;
    storage.setItem(manualCoursesKey(userId), JSON.stringify(codes));
    return true;
  } catch {
    return false;
  }
}

export function clearManualCourses(storage: StorageLike | undefined, userId: string): void {
  try {
    storage?.removeItem(manualCoursesKey(userId));
  } catch {
    // Storage is blocked; there's nothing saved to clear.
  }
}
