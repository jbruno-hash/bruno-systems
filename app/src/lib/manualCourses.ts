// Adding courses by hand when the student's program isn't available yet (S1-8).
import { REQUIREMENTS } from "@/data/program";
import { COURSES } from "@/data/sections";

/** Every course code the sample data knows: the Spring 2027 courses and every course the sample program lists. */
export const KNOWN_COURSE_CODES = new Set([...COURSES.map((c) => c.code), ...REQUIREMENTS.flatMap((r) => r.courseCodes)]);

/** "  bfin322 " -> "BFIN 322", "bfin 429a" -> "BFIN 429A". Returns null when it doesn't look like a course code. */
export function normalizeCode(input: string): string | null {
  const match = /^([A-Z]{2,4})\s*(\d{3}[A-Z]?)$/.exec(input.trim().toUpperCase());
  return match ? `${match[1]} ${match[2]}` : null;
}

/** Checks a typed code. Returns the cleaned-up code to add, or the message to show. */
export function checkManualCode(input: string, alreadyAdded: string[]): { code: string } | { error: string } {
  const code = normalizeCode(input);
  if (!code) return { error: 'Enter a course code like "BFIN 322".' };
  if (!KNOWN_COURSE_CODES.has(code)) return { error: `${code} isn't in the sample course list.` };
  if (alreadyAdded.includes(code)) return { error: `${code} is already on your list.` };
  return { code };
}
