// The choices on the program step (step 2), all read from programs.csv:
// - a major: Business Administration or Accounting
// - Business Administration: one or more concentrations; International Business only as a second one
//   (programs.csv also allows it with the Accounting major)
// - optional minors open to business students
import { getCatalog } from "@/data/catalog";
import { ACCOUNTING, BUSINESS_ADMINISTRATION } from "./requirements";
import type { Program, StudentProfile } from "./types";

export function majorChoices(): Program[] {
  return getCatalog().programs.filter((p) => p.type === "major");
}

/** Concentrations for a major. Accounting majors can only add a second-concentration-only one. */
export function concentrationChoices(major: string): Program[] {
  const all = getCatalog().programs.filter((p) => p.type === "concentration" && p.parentId === BUSINESS_ADMINISTRATION);
  if (major === BUSINESS_ADMINISTRATION) return all;
  if (major === ACCOUNTING) return all.filter((p) => p.secondConcentrationOnly);
  return [];
}

/** Minors a business student can take: hides "Non-business students only" (and similar) minors. */
export function minorChoices(): Program[] {
  return getCatalog().programs.filter((p) => p.type === "minor" && !/^non-business/i.test(p.availableTo));
}

/**
 * Why a second-concentration-only program (International Business) can't be checked yet, or null.
 * It needs another concentration first, unless the major is Accounting.
 */
export function secondOnlyProblem(profile: StudentProfile, program: Program): string | null {
  if (!program.secondConcentrationOnly || profile.major === ACCOUNTING) return null;
  const others = profile.concentrations.filter((id) => id !== program.id);
  return others.length === 0 ? `${program.name} can only be added as a second concentration.` : null;
}

/**
 * The concentrations after checking or unchecking one. Unchecking the last other concentration also
 * removes a second-only one, since it can't stand alone.
 */
export function toggleConcentration(profile: StudentProfile, id: string, on: boolean): string[] {
  const list = on ? [...profile.concentrations.filter((c) => c !== id), id] : profile.concentrations.filter((c) => c !== id);
  if (profile.major === ACCOUNTING) return list;
  const { programById } = getCatalog();
  const regular = list.filter((c) => !programById.get(c)?.secondConcentrationOnly);
  return regular.length === 0 ? [] : list;
}
