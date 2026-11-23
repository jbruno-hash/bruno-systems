import { describe, expect, test } from "vitest";
import { sectionName, sectionsFor } from "@/data/sections";
import { PRESETS, makeLimit } from "./limits";
import { buildRankedSchedules, latestEnd, missedPreferences, rankSchedules, toSchedule } from "./scheduler";

const [before9, finishBy530] = PRESETS;
const noFridays = makeLimit("soft", "F", "12:00 AM", "11:59 PM");
const section = (code: string, id: string) => sectionsFor(code).find((s) => s.sectionId === id)!;

describe("missedPreferences (S3-7)", () => {
  test("BMIS 445 W 6:00–8:30 PM misses 'Prefer to finish by 5:30 PM'", () => {
    const missed = missedPreferences([section("BMIS 445", "01"), section("OPER 340", "01")], [before9, finishBy530]);
    expect(missed).toHaveLength(1);
    expect(missed[0].limit.label).toBe("Prefer to finish by 5:30 PM");
    expect(missed[0].sections.map(sectionName)).toEqual(["BMIS 445-01"]);
  });

  test("hard limits are never counted as missed preferences", () => {
    expect(missedPreferences([section("BFIN 322", "01")], [before9])).toEqual([]);
  });
});

describe("toSchedule", () => {
  test("counts preferences met", () => {
    const s = toSchedule([section("BFIN 322", "02"), section("OPER 340", "01")], [before9, finishBy530, noFridays]);
    expect(s.preferencesMet).toBe(1); // meets 5:30, misses no-Fridays (both meet MWF)
    expect(s.missedPreferences.map((m) => m.limit.label)).toEqual(["Prefer no classes on Fri"]);
    expect(s.onlySectionExceptions).toEqual([]);
  });
});

describe("rankSchedules (S3-7)", () => {
  test("most preferences met first", () => {
    const limits = [finishBy530, noFridays];
    const meetsBoth = toSchedule([section("BFIN 322", "03")], limits); // TR 1:15–2:30
    const missesOne = toSchedule([section("BFIN 322", "02")], limits); // MWF: meets Friday
    const missesTwo = toSchedule([section("BFIN 422", "01"), section("BFIN 423", "02")], limits); // MWF + MW until 7:00 PM
    expect(rankSchedules([missesTwo, missesOne, meetsBoth])).toEqual([meetsBoth, missesOne, missesTwo]);
  });

  test("ties go to the schedule that ends earlier", () => {
    const early = toSchedule([section("BFIN 322", "02")], []); // ends 10:50 AM
    const late = toSchedule([section("BFIN 322", "03")], []); // ends 2:30 PM
    expect(latestEnd(early.sections)).toBeLessThan(latestEnd(late.sections));
    expect(rankSchedules([late, early])).toEqual([early, late]);
  });
});

describe("buildRankedSchedules with the sample courses", () => {
  test("BFIN 423-02 (MW until 7:00 PM) ranks below BFIN 423-01 when you prefer to finish by 5:30", () => {
    const ranked = buildRankedSchedules(["BFIN 322", "BFIN 423"], [before9, finishBy530]);
    const first = ranked[0];
    const last = ranked[ranked.length - 1];
    expect(first.preferencesMet).toBe(1);
    expect(last.sections.map(sectionName)).toContain("BFIN 423-02");
    expect(last.missedPreferences[0].limit.label).toBe("Prefer to finish by 5:30 PM");
  });

  test("every schedule with BMIS 445 misses the 5:30 preference, and says so", () => {
    const ranked = buildRankedSchedules(["BFIN 322", "ECON 355", "BMIS 445", "OPER 340", "BMIS 301"], [before9, finishBy530]);
    expect(ranked).toHaveLength(4);
    for (const s of ranked) {
      expect(s.preferencesMet).toBe(0);
      expect(s.missedPreferences[0].sections.map(sectionName)).toEqual(["BMIS 445-01"]);
    }
  });

  test("results stay in best-first order", () => {
    const ranked = buildRankedSchedules(["BFIN 322", "BFIN 422", "BMIS 342"], [finishBy530, noFridays]);
    for (let i = 1; i < ranked.length; i++) {
      expect(ranked[i - 1].preferencesMet).toBeGreaterThanOrEqual(ranked[i].preferencesMet);
    }
  });
});
