// Student scenarios on the real Gonzaga data (data/gonzaga_business_data), Spring 2027.
import { cleanup, render, screen, within } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, test } from "vitest";
import ChecklistStep from "@/components/wizard/ChecklistStep";
import NextTermStep from "@/components/wizard/NextTermStep";
import { getCatalog, sectionName, sectionsFor } from "@/data/catalog";
import { loadRealCatalogBeforeTests } from "@/test/realCatalog";
import { DEFAULT_DATA } from "@/state/appData";
import { PRESETS } from "./limits";
import { checkManualCode } from "./manualCourses";
import { NOT_OFFERED_TEXT, neededCourseCodes, notOffered, pickGroups, pickStatus } from "./nextTerm";
import { concentrationChoices } from "./programs";
import { checkPrereqs } from "./prerequisites";
import { coursesLeft, evaluate, programIdsFor, progressFor, takenAs } from "./requirements";
import { buildSchedules, isOnlySection } from "./scheduler";
import { sectionsOverlap, toMinutes } from "./time";
import type { Section, StudentProfile } from "./types";

loadRealCatalogBeforeTests();
afterEach(cleanup);

const student = (major: string, concentrations: string[] = [], minors: string[] = []): StudentProfile => ({
  year: "Junior",
  graduationTerm: "Spring 2028",
  major,
  concentrations,
  minors,
});

const groupOf = (profile: StudentProfile, taken: string[], programId: string, groupId: string) =>
  evaluate(profile, taken)
    .find((p) => p.program.id === programId)!
    .groups.find((g) => g.group.groupId === groupId)!;

const count = (list: string[], code: string) => list.filter((c) => c === code).length;

describe("Finance + Business Analytics", () => {
  const profile = student("MAJ_BUAD", ["CON_FINC", "CON_BUAN"]);

  test("needs BBA core + Business Administration + both concentrations", () => {
    expect(programIdsFor(profile)).toEqual(["BBA_CORE", "MAJ_BUAD", "CON_FINC", "CON_BUAN"]);
  });

  test("BMIS 301 is counted once across both concentrations", () => {
    const needed = neededCourseCodes(profile, []);
    expect(count(needed, "BMIS 301")).toBe(1);
    // Taking it completes it once: it counts for Business Analytics and isn't still needed anywhere.
    const after = evaluate(profile, ["BMIS 301"]);
    const countedIn = after.flatMap((p) => p.groups.filter((g) => g.counted.some((c) => c.codes.includes("BMIS 301"))).map(() => p.program.id));
    expect(countedIn).toEqual(["CON_BUAN"]);
    expect(neededCourseCodes(profile, ["BMIS 301"])).not.toContain("BMIS 301");
  });

  test("with MIS + Business Analytics (where both list it) BMIS 301 is still one course, and counts for both (rule R10)", () => {
    const misBa = student("MAJ_BUAD", ["CON_MIS", "CON_BUAN"]);
    expect(count(neededCourseCodes(misBa, []), "BMIS 301")).toBe(1);
    expect(groupOf(misBa, ["BMIS 301"], "CON_MIS", "req").counted[0].codes).toEqual(["BMIS 301"]);
    expect(groupOf(misBa, ["BMIS 301"], "CON_BUAN", "req").counted[0].codes).toEqual(["BMIS 301"]);
    // R10: MIS takes BMIS 443 instead of BMIS 302.
    expect(groupOf(misBa, [], "CON_MIS", "req").group.options.map((o) => o.text)).toEqual(["BMIS 301", "BMIS 443"]);
  });

  test("only one course may count for two concentrations (rule R7)", () => {
    const misBa = student("MAJ_BUAD", ["CON_MIS", "CON_BUAN"]);
    const ba = groupOf(misBa, ["BMIS 301", "BMIS 445"], "CON_BUAN", "req");
    expect(ba.counted.flatMap((c) => c.codes)).toEqual(["BMIS 301"]); // BMIS 445 already counts for MIS
    expect(ba.messages.join(" ")).toContain("only one course may count for two concentrations (rule R7)");
  });

  test("a concentration course can't also be the International/Experiential course (rule R6)", () => {
    const withIntb = student("MAJ_BUAD", ["CON_FINC", "CON_INTB"]);
    // BFIN 327 is required for International Business and has the BU-International attribute.
    const intl = groupOf(withIntb, ["BFIN 327"], "MAJ_BUAD", "intl_exp");
    expect(intl.status).toBe("not-started");
    expect(intl.messages.join(" ")).toContain("rule R6");
    // MGMT 355 (BU-International) isn't a Marketing course, so for a Marketing student it counts here.
    expect(groupOf(student("MAJ_BUAD", ["CON_MKTG"]), ["MGMT 355"], "MAJ_BUAD", "intl_exp").status).toBe("complete");
  });
});

describe("MIS + Operations and Supply Chain Management", () => {
  const profile = student("MAJ_BUAD", ["CON_MIS", "CON_OSCM"]);

  test("OPER 440 is needed but has no Spring 2027 section", () => {
    expect(neededCourseCodes(profile, [])).toContain("OPER 440");
    expect(sectionsFor("OPER 440")).toEqual([]);
    expect(notOffered(["OPER 440", "OPER 340"])).toEqual(["OPER 440"]);
    expect(pickStatus("OPER 440", ["OPER 340"], []).offered).toBe(false);
  });

  test('the next-term list says "Not offered Spring 2027" for OPER 440 and makes up no time', () => {
    render(
      createElement(NextTermStep, {
        profile,
        taken: ["OPER 340"],
        manualCourses: [],
        plan: DEFAULT_DATA.plan,
        onChange: () => {},
      }),
    );
    const oper440 = screen.getByRole("checkbox", { name: /^OPER 440/ }).closest("label")!;
    expect(oper440.textContent).toContain(NOT_OFFERED_TEXT);
    const oper345 = screen.getByRole("checkbox", { name: /^OPER 345/ }).closest("label")!;
    expect(oper345.textContent).not.toContain(NOT_OFFERED_TEXT);
  });

  test("verify_status is still read from programs.csv (but not shown)", () => {
    expect(getCatalog().programById.get("CON_OSCM")!.verify).toBe(true);
  });
});

describe("Accounting major", () => {
  const profile = student("MAJ_ACCT");

  test("needs BBA core + Accounting, nothing else", () => {
    expect(programIdsFor(profile)).toEqual(["BBA_CORE", "MAJ_ACCT"]);
    const acct = evaluate(profile, []).find((p) => p.program.id === "MAJ_ACCT")!;
    expect(acct.groups.map((g) => `${g.group.label}: ${g.needed}`)).toEqual(["Required: 6", "Accounting elective: 1"]);
    // BBA core: math 1 + lower 6 + statistics 1 + upper 5 + capstone 2 = 15; Accounting 6 + 1 = 7
    expect(progressFor(profile, []).left).toBe(22);
  });

  test("can add International Business as its only concentration (programs.csv note)", () => {
    expect(concentrationChoices("MAJ_ACCT").map((p) => p.id)).toEqual(["CON_INTB"]);
  });

  test("prerequisites: unmet blocks, 'may be taken concurrently' counts a pick, 'See Zagweb' only warns", () => {
    expect(pickStatus("ACCT 361", ["ACCT 260", "ACCT 261"], []).canPick).toBe(false);
    expect(checkPrereqs("ACCT 361", [], []).needs).toBe("ACCT 360");
    expect(pickStatus("ACCT 361", [], ["ACCT 360"]).canPick).toBe(true); // ACCT 360 may be taken concurrently
    expect(pickStatus("ACCT 464", [], ["ACCT 360"]).canPick).toBe(false); // not concurrent
    const zagweb = pickStatus("ACCT 311", [], []);
    expect([zagweb.prereqs.state, zagweb.canPick]).toEqual(["unknown", true]);
  });
});

describe("course_equivalents.csv", () => {
  test("checking off BMIS 331 (legacy) satisfies BMIS 301", () => {
    expect(getCatalog().courseByCode.get("BMIS 331")!.status).toBe("legacy");
    expect(takenAs("BMIS 301", new Set(["BMIS 331"]))).toBe("BMIS 331");
    const ba = groupOf(student("MAJ_BUAD", ["CON_BUAN"]), ["BMIS 331", "BMIS 441"], "CON_BUAN", "req");
    expect(ba.counted.map((c) => [c.option.text, c.codes])).toEqual([
      ["BMIS 301", ["BMIS 331"]],
      ["BMIS 302", ["BMIS 441"]],
    ]);
  });

  test("a cross-listed course counts both ways (BFIN 367 = ACCT 367)", () => {
    const finance = groupOf(student("MAJ_BUAD", ["CON_FINC"]), ["ACCT 367"], "CON_FINC", "req");
    expect(finance.counted).toEqual([{ option: expect.objectContaining({ text: "BFIN 367" }), codes: ["ACCT 367"] }]);
  });

  test("an honors equivalent counts for requirements and prerequisites (HONS 260 = ACCT 260)", () => {
    const lower = groupOf(student("MAJ_ACCT"), ["HONS 260"], "BBA_CORE", "lower");
    expect(lower.counted[0].codes).toEqual(["HONS 260"]);
    expect(checkPrereqs("ACCT 261", ["HONS 260"]).state).toBe("met");
  });

  test("a taken equivalent removes the course from the next-term list", () => {
    expect(neededCourseCodes(student("MAJ_BUAD", ["CON_BUAN"]), ["BMIS 331"])).not.toContain("BMIS 301");
  });
});

describe("a section that meets at more than one time", () => {
  // MATH 157-01 is one CRN with two rows: MWF 8:00–8:50 AM and T 8:25–9:15 AM.
  const math157 = () => sectionsFor("MATH 157").find((s) => s.sectionId === "01")!;

  test("is one choice with two meetings", () => {
    expect(math157().meetings.map((m) => `${m.days} ${m.startTime}`)).toEqual(["MWF 8:00 AM", "T 8:25 AM"]);
    expect(new Set(sectionsFor("MATH 157").map((s) => s.crn)).size).toBe(sectionsFor("MATH 157").length);
  });

  test("conflicts with a class that overlaps either meeting", () => {
    const tuesdayOnly: Section = {
      ...math157(),
      courseCode: "TEST 100",
      crn: "1",
      meetings: [{ days: "T", startTime: "9:00 AM", endTime: "9:50 AM", location: "" }],
    };
    expect(sectionsOverlap(math157(), tuesdayOnly)).toBe(true);
  });

  test("every meeting must fit: one early meeting rules out the whole section", () => {
    const schedules = buildSchedules(["MATH 157"], [PRESETS[0]]); // no class before 9:00 AM
    expect(schedules.length).toBeGreaterThan(0);
    expect(schedules.flat().map((s) => s.crn)).not.toContain(math157().crn);
  });
});

describe("adding a non-business course to the plan", () => {
  const finance = student("MAJ_BUAD", ["CON_FINC"]);

  test("PHIL 201 can be found, added, and scheduled with its real Spring 2027 sections", () => {
    expect(checkManualCode("phil201", [], [])).toEqual({ code: "PHIL 201" });
    const added = pickGroups(finance, [], ["PHIL 201"]).find((g) => g.addedByStudent)!;
    expect(added.codes).toEqual(["PHIL 201"]);
    expect(pickStatus("PHIL 201", [], []).canPick).toBe(true);
    const schedules = buildSchedules(["ACCT 260", "PHIL 201"], []);
    expect(schedules.length).toBeGreaterThan(0);
    const phil = schedules[0].find((s) => s.courseCode === "PHIL 201")!;
    expect(phil.instructor).not.toBe("");
    expect(phil.meetings[0].location).not.toBe("");
  });

  test("a religion core class with no Spring 2027 section is listed as not offered", () => {
    expect(checkManualCode("RELI 126", [], [])).toEqual({ code: "RELI 126" });
    expect(notOffered(["RELI 126"])).toEqual(["RELI 126"]);
  });
});

describe('"no class before 9am" schedule', () => {
  const plan = ["ACCT 260", "ECON 201", "BMIS 235", "PHIL 201", "MATH 157"];
  const before9 = PRESETS[0];

  test("every schedule has all five courses, nothing before 9:00 AM, and no time conflicts", () => {
    const schedules = buildSchedules(plan, [before9]);
    expect(schedules.length).toBeGreaterThan(0);
    for (const sections of schedules) {
      expect(sections.map((s) => s.courseCode)).toEqual(plan);
      for (const s of sections) {
        expect(isOnlySection(s)).toBe(false); // so no "Only section offered" exception applies
        for (const m of s.meetings) expect(toMinutes(m.startTime)).toBeGreaterThanOrEqual(9 * 60);
      }
      sections.forEach((a, i) => sections.slice(i + 1).forEach((b) => expect(sectionsOverlap(a, b), `${sectionName(a)} vs ${sectionName(b)}`).toBe(false)));
    }
  });

  test("sections with no set time never conflict", () => {
    const online = sectionsFor("BUSN 111").find((s) => s.meetings.length === 0)!;
    expect(online).toBeDefined();
    for (const s of sectionsFor("ACCT 260")) expect(sectionsOverlap(online, s)).toBe(false);
    expect(buildSchedules(["BUSN 111"], [before9]).flat().map((s) => s.crn)).toContain(online.crn);
  });
});

describe("prerequisite text the catalog uses", () => {
  test("parentheses group alternatives: (A or B) and C", () => {
    const text = getCatalog().courseByCode.get("BIOL 206")!.prerequisites;
    expect(text).toContain("BIOL 105");
    expect(checkPrereqs("BIOL 206", []).state).toBe("missing");
    expect(checkPrereqs("ACCT 261", []).needs).toBe("ACCT 260 or HONS 260");
    expect(checkPrereqs("ACCT 367", ["ACCT 260"]).needs).toBe("BFIN 320");
  });
});

describe("Business Administration's Concentration group on the checklist", () => {
  const renderChecklist = (profile: StudentProfile) =>
    render(createElement(ChecklistStep, { profile, taken: [], onChange: () => {} }));
  const groupBox = (id: string) => screen.getByTestId(`group-MAJ_BUAD-${id}`);

  test("is complete once a concentration is picked, and names the concentrations instead of CON_*", () => {
    expect(groupOf(student("MAJ_BUAD", ["CON_FINC"]), [], "MAJ_BUAD", "conc").status).toBe("complete");
    renderChecklist(student("MAJ_BUAD", ["CON_FINC", "CON_BUAN"]));
    const conc = groupBox("conc");
    expect(within(conc).getByTestId("group-status").textContent).toBe("Complete");
    expect(within(conc).getByTestId("concentration-names").textContent).toBe("Finance, Business Analytics");
    expect(conc.textContent).not.toContain("CON_");
    expect(conc.textContent).not.toContain("Check with your advisor");
    // Business Analytics is VERIFY in programs.csv, but no badge is shown.
    expect(screen.queryByText(/Verify with your advisor/)).toBeNull();
  });

  test("isn't complete with no concentration, and adds no course to the courses left", () => {
    const profile = student("MAJ_BUAD");
    const conc = groupOf(profile, [], "MAJ_BUAD", "conc");
    expect(conc.status).toBe("not-started");
    expect(coursesLeft(conc)).toBe(0);
  });

  test("a 'Not needed' group doesn't also say 'Check with your advisor'", () => {
    renderChecklist(student("MAJ_BUAD", ["CON_FINC", "CON_BUAN"]));
    const broad = groupBox("broad");
    expect(within(broad).getByTestId("group-status").textContent).toBe("Not needed");
    expect(broad.querySelector("legend")!.textContent).not.toContain("Check with your advisor");
  });

  test("with one concentration, Broadening still says to check with an advisor", () => {
    renderChecklist(student("MAJ_BUAD", ["CON_FINC"]));
    expect(groupBox("broad").querySelector("legend")!.textContent).toContain("Check with your advisor");
  });
});
