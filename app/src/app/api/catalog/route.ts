// GET /api/catalog -> the course catalog (courses, programs, requirements, rules, equivalents,
// sections) read from the CSV files in data/gonzaga_business_data. The browser asks once per visit.
// If the files are broken (e.g. a section names a course that isn't in courses.csv), this answers
// 500 with the list of problems instead of sending half-right data.
import type { CatalogData } from "@/data/catalog";
import { loadCatalogFromDisk } from "@/data/loadFromDisk";

// Read the files once per server start, not on every request.
let cached: CatalogData | null = null;

export async function GET(): Promise<Response> {
  try {
    cached ??= loadCatalogFromDisk();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    return Response.json({ error: message }, { status: 500 });
  }
  // The data only changes when the CSV files do, so the browser may keep it for an hour.
  return Response.json(cached, { headers: { "Cache-Control": "public, max-age=3600" } });
}
