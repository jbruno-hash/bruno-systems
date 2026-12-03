import { describe, expect, test } from "vitest";
import { type StorageLike, clearManualCourses, loadManualCourses, manualCoursesKey, saveManualCourses } from "./appData";

/** A pretend localStorage that keeps items in a Map. */
function fakeStorage(initial: Record<string, string> = {}): StorageLike & { items: Map<string, string> } {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
}

/** A localStorage that throws on every call, like some private-browsing modes. */
const blockedStorage: StorageLike = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
  removeItem: () => {
    throw new Error("blocked");
  },
};

describe("hand-added courses in the browser", () => {
  test("nothing saved yet gives an empty list", () => {
    expect(loadManualCourses(fakeStorage(), "student-1")).toEqual([]);
    expect(loadManualCourses(undefined, "student-1")).toEqual([]);
  });

  test("what's saved comes back the same, for that student only", () => {
    const storage = fakeStorage();
    expect(saveManualCourses(storage, "student-1", ["BFIN 322", "ECON 355"])).toBe(true);
    expect(loadManualCourses(storage, "student-1")).toEqual(["BFIN 322", "ECON 355"]);
    expect(loadManualCourses(storage, "student-2")).toEqual([]);
  });

  test("damaged or wrong-shaped saved text gives an empty list or drops the bad entries", () => {
    expect(loadManualCourses(fakeStorage({ [manualCoursesKey("s")]: "{not json" }), "s")).toEqual([]);
    expect(loadManualCourses(fakeStorage({ [manualCoursesKey("s")]: '{"a":1}' }), "s")).toEqual([]);
    expect(loadManualCourses(fakeStorage({ [manualCoursesKey("s")]: '["BFIN 322", 7]' }), "s")).toEqual(["BFIN 322"]);
  });

  test("blocked storage doesn't crash", () => {
    expect(loadManualCourses(blockedStorage, "s")).toEqual([]);
    expect(saveManualCourses(blockedStorage, "s", ["BFIN 322"])).toBe(false);
    expect(saveManualCourses(undefined, "s", ["BFIN 322"])).toBe(false);
    expect(() => clearManualCourses(blockedStorage, "s")).not.toThrow();
  });

  test("Start over clears the list", () => {
    const storage = fakeStorage();
    saveManualCourses(storage, "s", ["BFIN 322"]);
    clearManualCourses(storage, "s");
    expect(storage.items.size).toBe(0);
  });
});
