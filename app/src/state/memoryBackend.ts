// A pretend database for tests: keeps each user's data in memory instead of Supabase.
// Use it with __setBackendForTests() in store.ts. The real row conversions are tested in dbMapping.test.ts.
import { type AppData, DEFAULT_DATA } from "./appData";
import type { Backend, RemoteData } from "./remote";

export interface MemoryBackend extends Backend {
  saved: Map<string, AppData>;
  saves: number;
}

export function memoryBackend(): MemoryBackend {
  const backend: MemoryBackend = {
    saved: new Map(),
    saves: 0,
    async load(userId) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { version, manualCourses, ...rest } = structuredClone(backend.saved.get(userId) ?? DEFAULT_DATA);
      return rest satisfies RemoteData;
    },
    async save(userId, _prev, next) {
      backend.saves++;
      backend.saved.set(userId, structuredClone(next));
    },
    async clear(userId) {
      backend.saved.delete(userId);
    },
  };
  return backend;
}
