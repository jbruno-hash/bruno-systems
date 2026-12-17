// Adding any course from courses.csv to next term's plan (for example a University Core class or an
// elective), by typing its code or picking it from the search results.
import { findCourse } from "@/data/catalog";

/** "  bfin322 " -> "BFIN 322", "bfin 429a" -> "BFIN 429A", "cted1000" -> "CTED 1000". Null when it doesn't look like a code. */
export function normalizeCode(input: string): string | null {
  const match = /^([A-Z]{2,4})\s*(\d{3,4}[A-Z]?)$/.exec(input.trim().toUpperCase());
  return match ? `${match[1]} ${match[2]}` : null;
}

/** Checks a typed code. Returns the cleaned-up code to add, or the message to show. */
export function checkManualCode(input: string, alreadyAdded: string[], taken: string[] = []): { code: string } | { error: string } {
  const code = normalizeCode(input);
  if (!code) return { error: 'Enter a course code like "PHIL 201", or search by title.' };
  if (!findCourse(code)) return { error: `${code} isn't in the Gonzaga course catalog.` };
  if (taken.includes(code)) return { error: `You've already taken ${code}.` };
  if (alreadyAdded.includes(code)) return { error: `${code} is already on your list.` };
  return { code };
}
