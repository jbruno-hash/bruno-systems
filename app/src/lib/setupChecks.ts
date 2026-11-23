// Checks that decide whether the student can leave a setup step.
// Each returns the message to show, or null when the step is complete.
// Messages are the exact wording from specs/user-stories.md.
import { CONCENTRATION_GROUPS, SUPPORTED_MAJOR } from "@/data/program";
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

/** Step 2: a major is required (S1-5). Concentrations and minors are optional. */
export function checkProgramStep(profile: StudentProfile): string | null {
  return profile.major ? null : "Choose your major to continue.";
}

/**
 * The chosen programs the app has no requirement data for (S1-8), named the way the
 * message shows them: "Accounting", "Marketing concentration", "Spanish minor".
 */
export function unsupportedPrograms(profile: StudentProfile): string[] {
  const names: string[] = [];
  if (profile.major && profile.major !== SUPPORTED_MAJOR) names.push(profile.major);
  if (profile.major === SUPPORTED_MAJOR) {
    for (const c of profile.concentrations) if (!(c in CONCENTRATION_GROUPS)) names.push(`${c} concentration`);
  }
  for (const m of profile.minors) names.push(`${m} minor`);
  return names;
}
