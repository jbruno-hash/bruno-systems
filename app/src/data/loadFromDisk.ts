// Reads the CSV files from data/gonzaga_business_data and checks them. Runs on the server
// (the /api/catalog route) and in tests, never in the browser: it uses Node's file system.
import { readFileSync } from "node:fs";
import path from "node:path";
import type { CatalogData } from "./catalog";
import { CATALOG_FILES, parseCourses, parseEquivalents, parsePrograms, parseRequirements, parseRules } from "./catalogLoader";
import { SECTIONS_FILE, SECTIONS_TERM, parseSections } from "./sectionsLoader";
import { assertValidCatalog } from "./validateCatalog";

// The turbopackIgnore comments stop the bundler from shipping the whole project with this file;
// next.config.ts (outputFileTracingIncludes) names the CSV files to ship instead.

/** The data folder, relative to the app folder (where `npm run dev` and `npm test` run). */
export const DATA_DIR = path.join(/*turbopackIgnore: true*/ process.cwd(), "data", "gonzaga_business_data");

/** Reads, parses and checks every file. Throws (loudly) if a file is missing or the files disagree. */
export function loadCatalogFromDisk(dir = DATA_DIR): CatalogData {
  const read = (file: string) => readFileSync(path.join(/*turbopackIgnore: true*/ dir, file), "utf8");
  const data: CatalogData = {
    courses: parseCourses(read(CATALOG_FILES.courses)),
    programs: parsePrograms(read(CATALOG_FILES.programs)),
    requirements: parseRequirements(read(CATALOG_FILES.requirements)),
    equivalents: parseEquivalents(read(CATALOG_FILES.equivalents)),
    rules: parseRules(read(CATALOG_FILES.rules)),
    sections: parseSections(read(SECTIONS_FILE)),
    sectionsTerm: SECTIONS_TERM,
  };
  assertValidCatalog(data);
  return data;
}
