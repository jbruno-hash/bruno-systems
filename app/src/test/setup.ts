// Runs before every test file (vitest.config.mts): loads the small sample catalog, so code that
// calls getCatalog() works in tests. Tests about the real data call loadRealCatalogBeforeTests() instead.
import { setCatalog } from "@/data/catalog";
import { sampleCatalog } from "./sampleCatalog";

setCatalog(sampleCatalog());
