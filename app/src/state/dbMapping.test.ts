import { describe, expect, test } from "vitest";
import { REQUIREMENTS } from "@/data/program";
import { SECTIONS, sectionsFor } from "@/data/sections";
import { PRESETS, makeLimit } from "@/lib/limits";
import { toSchedule } from "@/lib/scheduler";
import { DEFAULT_DATA } from "./appData";
import {
  buildCatalogIds,
  catalogCourses,
  catalogLinks,
  catalogRequirements,
  catalogSections,
  favoriteName,
  favoriteSectionIds,
  favoritesFromRows,
  fromDbTime,
  limitFromRow,
  limitToRow,
  planFromRows,
  plannedToRows,
  profileFromRows,
  profileToRow,
  programsToRows,
  takenFromRows,
  takenToRows,
  toDbTime,
} from "./dbMapping";

/** A user's catalog copy with made-up ids, like the database would give back. */
const ids = buildCatalogIds(
  catalogCourses().map((c) => ({ id: `course:${c.code}`, code: c.code })),
  catalogRequirements().map((r) => ({ id: `req:${r.key}`, key: r.key })),
  catalogSections().map((s) => ({ id: `sec:${s.course_code}-${s.section_code}`, course_id: `course:${s.course_code}`, section_code: s.section_code })),
);

const section = (code: string, id: string) => sectionsFor(code).find((s) => s.sectionId === id)!;

describe("times", () => {
  test("app times become database times", () => {
    expect(toDbTime("8:00 AM")).toBe("08:00");
    expect(toDbTime("12:05 PM")).toBe("12:05");
    expect(toDbTime("12:00 AM")).toBe("00:00");
    expect(toDbTime("11:59 PM")).toBe("23:59");
  });

  test("database times come back as app times", () => {
    expect(fromDbTime("08:00:00")).toBe("8:00 AM");
    expect(fromDbTime("17:30:00")).toBe("5:30 PM");
    expect(fromDbTime("00:00")).toBe("12:00 AM");
    expect(() => fromDbTime("noon")).toThrow();
  });
});

describe("the catalog copy", () => {
  test("every course code appears once, including every course a requirement lists", () => {
    const codes = catalogCourses().map((c) => c.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const link of catalogLinks()) expect(codes).toContain(link.code);
    for (const s of SECTIONS) expect(codes).toContain(s.courseCode);
  });

  test("requirement keys are the app's ids and are unique", () => {
    const keys = catalogRequirements().map((r) => r.key);
    expect(keys).toEqual(REQUIREMENTS.map((r) => r.id));
    expect(new Set(keys).size).toBe(keys.length);
  });

  test("course-type requirements leave credits empty (decision 5)", () => {
    for (const r of catalogRequirements()) {
      if (r.type === "course") expect(r.credits).toBeNull();
      else expect(r.credits).toBe(3);
    }
  });

  test("sections use database times and carry the data date (NFR-3)", () => {
    const first = catalogSections()[0];
    expect(first).toEqual({
      course_code: "BFIN 322",
      section_code: "01",
      days: "MWF",
      start_time: "08:00",
      end_time: "08:50",
      data_as_of: "2026-11-15",
    });
    expect(catalogSections()).toHaveLength(SECTIONS.length);
  });
});

describe("profile", () => {
  const data = {
    ...DEFAULT_DATA,
    profile: { year: "Junior" as const, graduationTerm: "Spring 2028" as const, major: "Business Administration", concentrations: ["Finance"], minors: ["Spanish"] },
    wizardStep: 4,
    setupDone: true,
  };

  test("saves and loads the same profile, wizard step, and setup flag", () => {
    const loaded = profileFromRows(profileToRow(data), programsToRows(data));
    expect(loaded).toEqual({ profile: data.profile, wizardStep: 4, setupDone: true });
  });

  test("a student with no profile row yet starts at step 1", () => {
    expect(profileFromRows(null, [])).toEqual({ profile: DEFAULT_DATA.profile, wizardStep: 1, setupDone: false });
  });

  test("the saved step stays between 1 and 5", () => {
    expect(profileToRow({ ...data, wizardStep: 9 }).setup_step).toBe(5);
    expect(profileToRow({ ...data, wizardStep: 0 }).setup_step).toBe(1);
  });
});

describe("taken requirements", () => {
  test("a course, a category, and a choose-one option all come back the same", () => {
    const taken = ["engl-101", "core-history", "business-math:MATH 148"];
    const rows = takenToRows(taken, ids);
    expect(rows).toEqual([
      { requirement_id: "req:engl-101", course_id: null },
      { requirement_id: "req:core-history", course_id: null },
      { requirement_id: "req:business-math", course_id: "course:MATH 148" },
    ]);
    expect(takenFromRows(rows, ids)).toEqual(taken);
  });

  test("ids the catalog doesn't have are skipped", () => {
    expect(takenToRows(["no-such-requirement", "business-math:MATH 999"], ids)).toEqual([]);
    expect(takenFromRows([{ requirement_id: "req:gone", course_id: null }], ids)).toEqual([]);
  });
});

describe("next term plan", () => {
  test("picked courses come back the same", () => {
    const plan = { creditTarget: 12, pickedCourseCodes: ["BFIN 322", "ECON 355"] };
    expect(planFromRows({ credit_target: 12 }, plannedToRows(plan, ids), ids, DEFAULT_DATA.plan)).toEqual(plan);
  });

  test("a student with no plan row yet gets the defaults", () => {
    expect(planFromRows(null, [], ids, DEFAULT_DATA.plan)).toEqual(DEFAULT_DATA.plan);
  });
});

describe("time limits", () => {
  test("the presets come back the same, id and label included", () => {
    for (const limit of PRESETS) expect(limitFromRow(limitToRow(limit))).toEqual(limit);
  });

  test("a limit with a custom label keeps it", () => {
    const limit = { ...makeLimit("hard", "TR", "12:00 PM", "1:00 PM"), label: "Work shift" };
    expect(limitFromRow(limitToRow(limit))).toEqual(limit);
  });
});

describe("favorite schedules", () => {
  const swapped = toSchedule([section("BFIN 322", "03"), section("ECON 355", "02")], PRESETS);

  test("a favorite with a swapped section comes back the same", () => {
    const links = favoriteSectionIds(swapped, ids).map((section_id) => ({ favorite_schedule_id: "fav-1", section_id }));
    expect(links.map((l) => l.section_id)).toEqual(["sec:BFIN 322-03", "sec:ECON 355-02"]);
    expect(favoritesFromRows([{ id: "fav-1" }], links, ids, PRESETS)).toEqual([swapped]);
  });

  test("its saved name lists the sections", () => {
    expect(favoriteName(swapped)).toBe("BFIN 322-03 · ECON 355-02");
  });

  test("unknown sections are dropped, and a favorite with none left is dropped", () => {
    const links = [
      { favorite_schedule_id: "fav-1", section_id: "sec:BFIN 322-03" },
      { favorite_schedule_id: "fav-1", section_id: "sec:ECON 355-02" },
      { favorite_schedule_id: "fav-1", section_id: "sec:gone" },
      { favorite_schedule_id: "fav-2", section_id: "sec:gone" },
    ];
    expect(favoritesFromRows([{ id: "fav-1" }, { id: "fav-2" }], links, ids, PRESETS)).toEqual([swapped]);
  });
});
