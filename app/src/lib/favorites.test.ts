import { beforeEach, describe, expect, test } from "vitest";
import { sectionsFor } from "@/data/sections";
import { memoryBackend } from "@/state/memoryBackend";
import { __resetStoreForTests, __setBackendForTests, getData, loadForUser, updateData, whenSaved } from "@/state/store";
import { favoriteLabel, isFavorite, scheduleKey, toggleFavorite } from "./favorites";
import { PRESETS } from "./limits";
import { toSchedule } from "./scheduler";

const section = (code: string, id: string) => sectionsFor(code).find((s) => s.sectionId === id)!;
const a = toSchedule([section("BFIN 322", "02"), section("ECON 355", "02")], PRESETS);
const b = toSchedule([section("BFIN 322", "03"), section("ECON 355", "02")], PRESETS); // a with BFIN 322 swapped

describe("favorites (S3-12)", () => {
  test("the key ignores section order", () => {
    expect(scheduleKey([section("ECON 355", "02"), section("BFIN 322", "02")])).toBe(scheduleKey(a.sections));
    expect(scheduleKey(a.sections)).toBe("BFIN 322-02 ECON 355-02");
  });

  test("toggle adds, then removes", () => {
    const once = toggleFavorite([], a);
    expect(once).toEqual([a]);
    expect(isFavorite(once, a.sections)).toBe(true);
    expect(toggleFavorite(once, a)).toEqual([]);
  });

  test("a swapped schedule is a different favorite", () => {
    const both = toggleFavorite(toggleFavorite([], a), b);
    expect(both).toHaveLength(2);
    expect(isFavorite(both, b.sections)).toBe(true);
    expect(toggleFavorite(both, a)).toEqual([b]);
  });

  test("toggle never changes the list it was given", () => {
    const list = [a];
    toggleFavorite(list, b);
    toggleFavorite(list, a);
    expect(list).toEqual([a]);
  });

  test("label lists the sections", () => {
    expect(favoriteLabel(a)).toBe("BFIN 322-02 · ECON 355-02");
  });
});

// Saving to Supabase is checked with a pretend database here; the row conversions
// (and dropping a damaged favorite) are tested in src/state/dbMapping.test.ts.
describe("favorites are saved to the student's account", () => {
  beforeEach(() => {
    localStorage.clear();
    __resetStoreForTests();
  });

  test("a favorite survives a reload, with its swapped section", async () => {
    const db = memoryBackend();
    __setBackendForTests(db);
    await loadForUser("student-1");
    updateData((d) => ({ favorites: toggleFavorite(d.favorites, b) }));
    expect(getData().favorites).toEqual([b]);

    await whenSaved();
    __resetStoreForTests(); // like reloading the page
    __setBackendForTests(db);
    await loadForUser("student-1");
    expect(getData().favorites).toEqual([b]);
    expect(isFavorite(getData().favorites, b.sections)).toBe(true);
  });
});
