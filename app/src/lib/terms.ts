// Terms: the current term is Fall 2026, so next term is Spring 2027 (specs/v1-spec.md).
// Only fall and spring count. Students see graduation terms as "May 2028" (spring) or
// "Dec 2027" (fall).
import type { Term } from "./types";

export const CURRENT_TERM: Term = "Fall 2026";
export const NEXT_TERM: Term = "Spring 2027";

/**
 * First and last day of each term, as "YYYY-MM-DD". Used to show the holidays that fall in a term.
 * Assumption: approximate dates. The spec doesn't give them; replace with Gonzaga's academic calendar.
 */
export const TERM_DATES: Partial<Record<Term, { start: string; end: string }>> = {
  "Spring 2027": { start: "2027-01-12", end: "2027-05-07" },
};

/** Turns a term into a number that goes up by 1 each term, so terms can be compared and subtracted. */
export function termIndex(term: Term): number {
  const [season, year] = term.split(" ");
  return Number(year) * 2 + (season === "Fall" ? 1 : 0);
}

/** The opposite of termIndex. */
function termFromIndex(index: number): Term {
  return `${index % 2 === 1 ? "Fall" : "Spring"} ${Math.floor(index / 2)}` as Term;
}

/** "Spring 2028" -> "May 2028", "Fall 2027" -> "Dec 2027". */
export function graduationLabel(term: Term): string {
  const [season, year] = term.split(" ");
  return `${season === "Spring" ? "May" : "Dec"} ${year}`;
}

/**
 * Choices for the "Expected graduation" menu: from Spring 2026 to Fall 2030.
 * The two past/current terms are kept so the "Pick a graduation term after Fall 2026" message can be tested.
 */
export const GRADUATION_TERMS: Term[] = Array.from(
  { length: termIndex("Fall 2030") - termIndex("Spring 2026") + 1 },
  (_, i) => termFromIndex(termIndex("Spring 2026") + i),
);

/** True when the graduation term comes after the current term. */
export function isValidGraduationTerm(term: Term): boolean {
  return termIndex(term) > termIndex(CURRENT_TERM);
}

/**
 * Fall and spring terms from next term through the graduation term.
 * May 2028 = Spring 2027, Fall 2027, Spring 2028 = 3. Zero when the graduation term isn't valid.
 */
export function termsLeft(graduationTerm: Term): number {
  return Math.max(0, termIndex(graduationTerm) - termIndex(CURRENT_TERM));
}
