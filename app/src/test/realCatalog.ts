// The real Gonzaga catalog from data/gonzaga_business_data, for tests about the real data.
// Read once per test file. Call loadRealCatalogBeforeTests() at the top of a test file (it replaces the sample).
import { beforeAll } from "vitest";
import { type Catalog, buildCatalog, setCatalog } from "@/data/catalog";
import { loadCatalogFromDisk } from "@/data/loadFromDisk";

let real: Catalog | null = null;

export function realCatalog(): Catalog {
  real ??= buildCatalog(loadCatalogFromDisk());
  return real;
}

export function loadRealCatalogBeforeTests(): void {
  beforeAll(() => setCatalog(realCatalog()));
}
