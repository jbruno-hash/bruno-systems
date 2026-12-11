// npm run check-data: reads and checks the CSV files in data/gonzaga_business_data, the same way
// the app does, and prints a short summary. Run it after dropping in a newer sections file.
// Exits with an error (and the list of problems) if anything doesn't line up.
import { loadCatalogFromDisk } from "../src/data/loadFromDisk";

try {
  const data = loadCatalogFromDisk();
  const main = data.sections.filter((s) => s.campus === "Main" && s.level === "undergraduate");
  console.log(`OK: ${data.courses.length} courses, ${data.programs.length} programs, ${data.requirements.length} requirement groups,`);
  console.log(`    ${data.equivalents.length} equivalents, ${data.rules.length} rules,`);
  console.log(`    ${data.sections.length} ${data.sectionsTerm} sections (${main.length} main-campus undergraduate).`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
