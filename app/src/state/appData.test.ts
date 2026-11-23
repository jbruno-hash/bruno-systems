import { describe, expect, test } from "vitest";
import { type AppData, DEFAULT_DATA, STORAGE_KEY, type StorageLike, clearData, loadData, saveData } from "./appData";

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

const junior: AppData = {
  ...DEFAULT_DATA,
  profile: {
    year: "Junior",
    graduationTerm: "Spring 2028",
    major: "Business Administration",
    concentrations: ["Finance", "Business Analytics"],
    minors: [],
  },
  taken: ["engl-101", "core-history"],
  plan: { creditTarget: 15, pickedCourseCodes: ["BFIN 322", "ECON 355"] },
  wizardStep: 3,
};

describe("loadData", () => {
  test("a first visit starts fresh", () => {
    expect(loadData(fakeStorage())).toEqual(DEFAULT_DATA);
  });

  test("no storage at all (on the server) starts fresh", () => {
    expect(loadData(undefined)).toEqual(DEFAULT_DATA);
  });

  test("damaged saved text starts fresh instead of crashing", () => {
    expect(loadData(fakeStorage({ [STORAGE_KEY]: "{not json" }))).toEqual(DEFAULT_DATA);
  });

  test("blocked storage starts fresh instead of crashing", () => {
    expect(loadData(blockedStorage)).toEqual(DEFAULT_DATA);
  });

  test("data from a different version starts fresh", () => {
    const old = JSON.stringify({ ...junior, version: 0 });
    expect(loadData(fakeStorage({ [STORAGE_KEY]: old }))).toEqual(DEFAULT_DATA);
  });

  test("missing or wrong-shaped fields are filled from the defaults", () => {
    const partial = JSON.stringify({ version: 1, profile: { year: "Senior" }, taken: "oops" });
    const data = loadData(fakeStorage({ [STORAGE_KEY]: partial }));
    expect(data.profile).toEqual({ ...DEFAULT_DATA.profile, year: "Senior" });
    expect(data.taken).toEqual([]);
    expect(data.plan).toEqual(DEFAULT_DATA.plan);
    expect(data.manualCourses).toEqual([]); // saved before Task 13 added this field
  });
});

describe("saveData and clearData", () => {
  test("what's saved comes back the same", () => {
    const storage = fakeStorage();
    expect(saveData(storage, junior)).toBe(true);
    expect(loadData(storage)).toEqual(junior);
  });

  test("blocked storage reports false instead of crashing", () => {
    expect(saveData(blockedStorage, junior)).toBe(false);
    expect(saveData(undefined, junior)).toBe(false);
  });

  test("Start over clears the saved data", () => {
    const storage = fakeStorage();
    saveData(storage, junior);
    clearData(storage);
    expect(storage.items.size).toBe(0);
    expect(loadData(storage)).toEqual(DEFAULT_DATA);
    expect(() => clearData(blockedStorage)).not.toThrow();
  });
});
