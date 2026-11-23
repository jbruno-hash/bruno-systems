// Checks that decide whether the student can leave a setup step.
// Each returns the message to show, or null when the step is complete.
// Messages are the exact wording from specs/user-stories.md.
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
