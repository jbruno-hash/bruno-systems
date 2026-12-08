import { describe, expect, test } from "vitest";
import { sectionName, sectionsFor } from "@/data/sections";
import { PRESETS } from "./limits";
import { checkSwap, overlappingSections, swapAlerts } from "./swap";
import type { Section } from "./types";

const [before9, finishBy530] = PRESETS;
const limits = [before9, finishBy530];
const section = (code: string, id: string) => sectionsFor(code).find((s) => s.sectionId === id)!;
const names = (sections: Section[]) => sections.map(sectionName);

// A schedule that fits both limits: BFIN 322-02 MWF 10:00, ECON 355-02 TR 10:50, BFIN 423-01 TR 1:15.
const schedule = [section("BFIN 322", "02"), section("ECON 355", "02"), section("BFIN 423", "01")];

describe("checkSwap (S3-10, S3-11)", () => {
  test("a clean swap has no problems and replaces only that course", () => {
    // With no limits, BFIN 423-02 (MW 5:45 PM) clashes with nothing.
    const result = checkSwap(schedule, section("BFIN 423", "02"), []);
    expect(result.overlaps).toEqual([]);
    expect(result.contradicts).toEqual([]);
    expect(names(result.sections)).toEqual(["BFIN 322-02", "ECON 355-02", "BFIN 423-02"]);
  });

  test("BFIN 322-03 (TR 1:15) overlaps BFIN 423-01 (TR 1:15)", () => {
    const result = checkSwap(schedule, section("BFIN 322", "03"), limits);
    expect(names(result.overlaps)).toEqual(["BFIN 423-01"]);
    expect(result.contradicts).toEqual([]);
    expect(names(result.sections)).toEqual(["BFIN 322-03", "ECON 355-02", "BFIN 423-01"]);
  });

  test("BFIN 322-01 (MWF 8:00) breaks the hard limit 'No classes before 9:00 AM'", () => {
    const result = checkSwap(schedule, section("BFIN 322", "01"), limits);
    expect(result.overlaps).toEqual([]);
    expect(result.contradicts).toEqual([before9]);
  });

  test("BFIN 423-02 (MW until 7:00 PM) breaks the preference 'Prefer to finish by 5:30 PM'", () => {
    expect(checkSwap(schedule, section("BFIN 423", "02"), limits).contradicts).toEqual([finishBy530]);
  });

  test("a swap can both overlap and contradict", () => {
    const withEcon01 = [section("BFIN 322", "02"), section("ECON 355", "01")]; // ECON 355-01 is MWF 8:00
    const result = checkSwap(withEcon01, section("BFIN 322", "01"), limits);
    expect(names(result.overlaps)).toEqual(["ECON 355-01"]);
    expect(result.contradicts).toEqual([before9]);
  });

  test("the course's own old section is never counted as an overlap", () => {
    expect(checkSwap([section("BFIN 322", "02")], section("BFIN 322", "02"), []).overlaps).toEqual([]);
  });
});

describe("overlappingSections", () => {
  test("finds both classes in an overlap, and nothing in a clean schedule", () => {
    expect(overlappingSections(schedule)).toEqual([]);
    const clashing = checkSwap(schedule, section("BFIN 322", "03"), []).sections;
    expect(names(overlappingSections(clashing))).toEqual(["BFIN 322-03", "BFIN 423-01"]);
  });
});

describe("swapAlerts", () => {
  const alertsFor = (sections: Section[], next: Section) => swapAlerts(next, checkSwap(sections, next, limits));

  test("no alerts for a clean swap", () => {
    expect(swapAlerts(section("BFIN 423", "02"), checkSwap(schedule, section("BFIN 423", "02"), []))).toEqual([]);
  });

  test("an overlap names both classes and the shared days", () => {
    expect(alertsFor(schedule, section("BFIN 322", "03"))).toEqual([
      { title: "This overlaps with another section", details: ["BFIN 322-03 overlaps BFIN 423-01 on Tue, Thu."] },
    ]);
  });

  test("a hard limit and a soft preference are worded differently", () => {
    expect(alertsFor(schedule, section("BFIN 322", "01"))[0]).toEqual({
      title: "This contradicts a preference/limit",
      details: ["BFIN 322-01 breaks your limit “No classes before 9:00 AM”."],
    });
    expect(alertsFor(schedule, section("BFIN 423", "02"))[0].details).toEqual([
      "BFIN 423-02 breaks your preference “Prefer to finish by 5:30 PM”.",
    ]);
  });

  test("overlap comes first when both apply", () => {
    const withEcon01 = [section("BFIN 322", "02"), section("ECON 355", "01")];
    expect(alertsFor(withEcon01, section("BFIN 322", "01")).map((a) => a.title)).toEqual([
      "This overlaps with another section",
      "This contradicts a preference/limit",
    ]);
  });
});

describe("acceptance criteria: S3", () => {
  test("S3: swapping to a section that breaks a hard limit shows 'This contradicts a preference/limit'", () => {
    const early = section("BFIN 322", "01"); // MWF 8:00 AM, before the 9:00 AM limit
    const alerts = swapAlerts(early, checkSwap(schedule, early, limits));
    expect(alerts.map((a) => a.title)).toEqual(["This contradicts a preference/limit"]);
  });

  test("S3: swapping to a section that breaks nothing shows no alert", () => {
    const clean = section("BFIN 322", "02");
    expect(swapAlerts(clean, checkSwap(schedule, clean, limits))).toEqual([]);
  });
});
