import { describe, expect, test } from "vitest";
import { sectionsFor } from "@/data/catalog";
import { PRESETS, makeLimit } from "@/lib/limits";
import { toSchedule } from "@/lib/scheduler";
import { DEFAULT_DATA } from "./appData";
import {
  favoriteCrns,
  favoriteName,
  favoritesFromRows,
  fromDbTime,
  limitFromRow,
  limitToRow,
  planFromRows,
  planToRow,
  plannedToRows,
  profileFromRows,
  profileToRow,
  programsToRows,
  takenFromRows,
  takenToRows,
  toDbTime,
} from "./dbMapping";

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

describe("profile", () => {
  const data = {
    ...DEFAULT_DATA,
    profile: { year: "Junior" as const, graduationTerm: "Spring 2028" as const, major: "MAJ_BUAD", concentrations: ["CON_FINC"], minors: ["MIN_ECON"] },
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

describe("taken courses", () => {
  test("course codes are saved as rows and come back the same", () => {
    const taken = ["BMIS 331", "ACCT 260", "PHIL 201"];
    expect(takenToRows(taken)).toEqual([{ course_code: "BMIS 331" }, { course_code: "ACCT 260" }, { course_code: "PHIL 201" }]);
    expect(takenFromRows(takenToRows(taken))).toEqual(taken);
  });

  test("a course is saved once even if listed twice", () => {
    expect(takenToRows(["ACCT 260", "ACCT 260"])).toEqual([{ course_code: "ACCT 260" }]);
  });
});

describe("next term plan", () => {
  test("picked courses and the Florence option come back the same", () => {
    const plan = { creditTarget: 12, pickedCourseCodes: ["BFIN 322", "PHIL 201"], studyingInFlorence: true };
    expect(planToRow(plan)).toEqual({ credit_target: 12, studying_in_florence: true });
    expect(planFromRows(planToRow(plan), plannedToRows(plan), DEFAULT_DATA.plan)).toEqual(plan);
  });

  test("a student with no plan row yet gets the defaults", () => {
    expect(planFromRows(null, [], DEFAULT_DATA.plan)).toEqual(DEFAULT_DATA.plan);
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

  test("a favorite is saved by CRN and comes back the same, swaps included", () => {
    const links = favoriteCrns(swapped).map((crn) => ({ favorite_schedule_id: "fav-1", crn }));
    expect(links.map((l) => l.crn)).toEqual([section("BFIN 322", "03").crn, section("ECON 355", "02").crn]);
    expect(favoritesFromRows([{ id: "fav-1" }], links, PRESETS)).toEqual([swapped]);
  });

  test("its saved name lists the sections", () => {
    expect(favoriteName(swapped)).toBe("BFIN 322-03 · ECON 355-02");
  });

  test("CRNs no longer in the sections file are dropped, and a favorite with none left is dropped", () => {
    const links = [
      ...favoriteCrns(swapped).map((crn) => ({ favorite_schedule_id: "fav-1", crn })),
      { favorite_schedule_id: "fav-1", crn: "99999" },
      { favorite_schedule_id: "fav-2", crn: "99999" },
    ];
    expect(favoritesFromRows([{ id: "fav-1" }, { id: "fav-2" }], links, PRESETS)).toEqual([swapped]);
  });
});
