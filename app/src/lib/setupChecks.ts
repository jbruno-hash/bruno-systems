// Checks that decide whether the student can leave a setup step.
// Each returns the message to show, or null when the step is complete.
// Messages are the exact wording from specs/user-stories.md.
import { getCatalog } from "@/data/catalog";
import type { AppData } from "@/state/appData";
import { concentrationChoices, minorChoices, secondOnlyProblem } from "./programs";
import { BUSINESS_ADMINISTRATION } from "./requirements";
import { CURRENT_TERM, isValidGraduationTerm } from "./terms";
import type { StudentProfile } from "./types";

/** S1-6: shown as soon as a past or current graduation term is picked. */
export function graduationTermProblem(profile: StudentProfile): string | null {
  if (profile.graduationTerm && !isValidGraduationTerm(profile.graduationTerm)) {
    return `Pick a graduation term after ${CURRENT_TERM}.`;
  }
  return null;
}

/** Step 1: year and expected graduation term (S1-5, S1-6). */
export function checkYearStep(profile: StudentProfile): string | null {
  if (!profile.year) return "Choose your year to continue.";
  if (!profile.graduationTerm) return "Choose your graduation term to continue.";
  return graduationTermProblem(profile);
}

/**
 * Step 2: a major is required (S1-5). Business Administration needs at least one concentration,
 * and International Business only counts as a second one (rule R8).
 */
export function checkProgramStep(profile: StudentProfile): string | null {
  if (!profile.major) return "Choose your major to continue.";
  if (profile.major === BUSINESS_ADMINISTRATION && profile.concentrations.length === 0) {
    return "Choose at least one concentration to continue.";
  }
  for (const id of profile.concentrations) {
    const program = getCatalog().programById.get(id);
    const problem = program && secondOnlyProblem(profile, program);
    if (problem) return `${problem} Choose another concentration too.`;
  }
  return null;
}

/**
 * Saved data from before the real Gonzaga data (e.g. major "Business Administration" instead of
 * "MAJ_BUAD") or a program no longer in programs.csv: drop what's unknown, and send the student
 * back to the program step if their major is gone.
 */
export function cleanLoadedData(data: AppData): AppData {
  const { programById } = getCatalog();
  const { profile } = data;
  const majorOk = programById.get(profile.major)?.type === "major";
  const concentrationIds = new Set(concentrationChoices(profile.major).map((p) => p.id));
  const minorIds = new Set(minorChoices().map((p) => p.id));
  const cleaned: StudentProfile = {
    ...profile,
    major: majorOk ? profile.major : "",
    concentrations: profile.concentrations.filter((id) => concentrationIds.has(id)),
    minors: profile.minors.filter((id) => minorIds.has(id)),
  };
  if (majorOk && JSON.stringify(cleaned) === JSON.stringify(profile)) return data;
  const oldMajor = profile.major !== "" && !majorOk; // e.g. "Business Administration" from the fake-data version
  const backToProgram = oldMajor && (data.setupDone || data.wizardStep > 2);
  return {
    ...data,
    profile: cleaned,
    setupDone: backToProgram ? false : data.setupDone,
    wizardStep: backToProgram ? 2 : data.wizardStep,
  };
}
