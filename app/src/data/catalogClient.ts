// Loads the catalog in the browser: one request to /api/catalog, then setCatalog().
// Later calls reuse the same request, so the catalog is fetched once per visit.
import { type CatalogData, hasCatalog, setCatalog } from "./catalog";

let loading: Promise<void> | null = null;

export function ensureCatalog(): Promise<void> {
  if (hasCatalog()) return Promise.resolve();
  loading ??= (async () => {
    const response = await fetch("/api/catalog");
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const error = body && typeof body === "object" && "error" in body ? String(body.error) : `status ${response.status}`;
      throw new Error(`Couldn't load the course list (${error}).`);
    }
    setCatalog(body as CatalogData);
  })().catch((error) => {
    loading = null; // let "Try again" ask again
    throw error;
  });
  return loading;
}
