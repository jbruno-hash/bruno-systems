// Everything the app remembers about the student, and safe ways to load and save it.
// v1 keeps it all in the browser's localStorage (specs/v1-spec.md, "Data").
import type {
  FavoriteSchedules,
  NextTermPlan,
  StudentProfile,
  TakenRequirements,
  TimeLimit,
} from "@/lib/types";

export const STORAGE_KEY = "my-schedule:v1";
const VERSION = 1;

export interface AppData {
  version: typeof VERSION;
  profile: StudentProfile;
  taken: TakenRequirements;
  plan: NextTermPlan;
  limits: TimeLimit[];
  favorites: FavoriteSchedules;
  /** Courses added by hand because the student's program isn't available yet (S1-8). */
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
  plan: { creditTarget: 15, pickedCourseCodes: [] },
  limits: [],
  favorites: [],
  manualCourses: [],
  wizardStep: 1,
  setupDone: false,
};

/** The parts of localStorage the app uses. Lets tests pass in a fake. */
export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const arrayOr = <T>(value: unknown, fallback: T[]): T[] => (Array.isArray(value) ? (value as T[]) : fallback);

/**
 * Reads the saved data. Returns a fresh start when nothing is saved, the saved
 * text is damaged, it's from a different version, or the browser blocks storage.
 * Missing fields are filled in from the defaults, so adding a field later is safe.
 */
export function loadData(storage: StorageLike | undefined): AppData {
  try {
    const text = storage?.getItem(STORAGE_KEY);
    if (!text) return DEFAULT_DATA;
    const saved: unknown = JSON.parse(text);
    if (!isObject(saved) || saved.version !== VERSION) return DEFAULT_DATA;

    const profile = isObject(saved.profile) ? saved.profile : {};
    const plan = isObject(saved.plan) ? saved.plan : {};
    return {
      ...DEFAULT_DATA,
      profile: {
        ...DEFAULT_DATA.profile,
        ...profile,
        concentrations: arrayOr(profile.concentrations, []),
        minors: arrayOr(profile.minors, []),
      },
      taken: arrayOr(saved.taken, []),
      plan: {
        creditTarget: typeof plan.creditTarget === "number" ? plan.creditTarget : DEFAULT_DATA.plan.creditTarget,
        pickedCourseCodes: arrayOr(plan.pickedCourseCodes, []),
      },
      limits: arrayOr(saved.limits, []),
      // A damaged favorite (no sections list) is dropped instead of breaking the results screen.
      favorites: arrayOr<FavoriteSchedules[number]>(saved.favorites, []).filter((f) => isObject(f) && Array.isArray(f.sections)),
      manualCourses: arrayOr(saved.manualCourses, []),
      wizardStep: typeof saved.wizardStep === "number" ? saved.wizardStep : DEFAULT_DATA.wizardStep,
      setupDone: saved.setupDone === true,
    };
  } catch {
    return DEFAULT_DATA;
  }
}

/** Saves the data. Returns false (instead of crashing) when the browser blocks storage or it's full. */
export function saveData(storage: StorageLike | undefined, data: AppData): boolean {
  try {
    if (!storage) return false;
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

/** Removes the saved data ("Start over"). */
export function clearData(storage: StorageLike | undefined): void {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // Storage is blocked; there's nothing saved to clear.
  }
}
