// @vitest-environment node
// Loading the CSV files: the CSV reader, the loaders, the "fail loudly" check, and the indexes.
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { SAMPLE_COURSES_CSV, sampleCatalog } from "@/test/sampleCatalog";
import { realCatalog, loadRealCatalogBeforeTests } from "@/test/realCatalog";
import { type CatalogData, getCatalog, searchCourses, sectionsFor } from "./catalog";
import { CATALOG_FILES, parseCourses, parseRequirements } from "./catalogLoader";
import { parseCsv, parseCsvRows } from "./csv";
import { DATA_DIR, loadCatalogFromDisk } from "./loadFromDisk";
import { SECTIONS_FILE, from24Hour, parseSections } from "./sectionsLoader";
import { assertValidCatalog, catalogProblems } from "./validateCatalog";

const HEADER = "term,course_code,section,crn,title,credits,campus,schedule_type,days,start_time,end_time,location,instructor,level";

describe("CSV reader", () => {
  test("quoted commas, doubled quotes, line breaks in quotes, and Windows line endings", () => {
    const text = 'a,b,c\r\n1,"Hoag, Matt","say ""hi"""\r\n2,"two\nlines",\r\n';
    expect(parseCsvRows(text)).toEqual([
      ["a", "b", "c"],
      ["1", "Hoag, Matt", 'say "hi"'],
      ["2", "two\nlines", ""],
    ]);
  });

  test("a missing column fails loudly, naming the file", () => {
    expect(() => parseCsv("a,b\n1,2", "test.csv", ["a", "c"])).toThrow("test.csv is missing column(s): c.");
  });
});

describe("sections loader", () => {
  test("24-hour times become app times", () => {
    expect(from24Hour("09:05")).toBe("9:05 AM");
    expect(from24Hour("13:50")).toBe("1:50 PM");
    expect(from24Hour("")).toBeNull();
  });

  test("rows with the same CRN are one section with several meetings", () => {
    const sections = parseSections(`${HEADER}
Spring 2027,ACCT 489,02,22169,The Art of Accounting,0,Main,Lecture,S,08:00,12:00,Jepson Center 113,"McNellis, Casey",undergraduate
Spring 2027,ACCT 489,02,22169,The Art of Accounting,0,Main,Lecture,F,14:30,18:30,Jepson Center 113,"McNellis, Casey",undergraduate`);
    expect(sections).toHaveLength(1);
    expect(sections[0]).toMatchObject({ crn: "22169", instructor: "McNellis, Casey", credits: 0 });
    expect(sections[0].meetings).toEqual([
      { days: "S", startTime: "8:00 AM", endTime: "12:00 PM", location: "Jepson Center 113" },
      { days: "F", startTime: "2:30 PM", endTime: "6:30 PM", location: "Jepson Center 113" },
    ]);
  });

  test("a row with no days or times (online, internship, half filled in) adds no meeting", () => {
    const sections = parseSections(`${HEADER}
Spring 2027,BUSN 497,01,20001,Internship,3,Main,Internship,,,,,Staff,undergraduate
Spring 2027,GERM 202,01,20002,Intermediate German,4,Main,Lecture,,11:15,12:05,,Staff,undergraduate`);
    expect(sections.map((s) => s.meetings)).toEqual([[], []]);
  });

  test("a newer sections file only needs the documented columns, and a wrong term fails loudly", () => {
    expect(() => parseSections(`${HEADER}\nFall 2027,ACCT 260,01,1,X,3,Main,Lecture,TR,12:35,13:50,,Staff,undergraduate`)).toThrow(
      `${SECTIONS_FILE} has problems`,
    );
  });
});

describe("validation fails loudly (unknown course codes)", () => {
  const base = (): CatalogData => {
    const c = sampleCatalog();
    return { courses: c.courses, programs: c.programs, requirements: c.requirements, equivalents: c.equivalents, rules: c.rules, sections: c.sections, sectionsTerm: c.sectionsTerm };
  };

  test("the sample catalog has no problems", () => {
    expect(catalogProblems(base())).toEqual([]);
  });

  test("a requirement naming a course that isn't in courses.csv", () => {
    const data = base();
    data.requirements = [
      ...data.requirements,
      ...parseRequirements(`program_id,group_id,group_label,rule_type,choose_count,credits_required,option,match_type,notes
CON_FINC,x,Typo,ALL,,,BFIN 999,COURSE,
CON_FINC,y,Lab,CHOOSE_N,1,,ENVS 103 + ENVS 103Z,COURSE_SET,`),
    ];
    expect(() => assertValidCatalog(data)).toThrow(/requirements\.csv: CON_FINC \/ x names BFIN 999, which isn't in courses\.csv/);
    expect(catalogProblems(data)).toContain("requirements.csv: CON_FINC / y names ENVS 103Z, which isn't in courses.csv");
  });

  test("a section naming a course that isn't in courses.csv", () => {
    const data = base();
    data.sections = [...data.sections, { ...data.sections[0], crn: "99999", courseCode: "ZZZZ 101" }];
    expect(() => assertValidCatalog(data)).toThrow("sections file: CRN 99999 is for ZZZZ 101, which isn't in courses.csv");
  });

  test("loading from disk fails loudly too, so /api/catalog never sends half-right data", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "catalog-"));
    for (const file of [...Object.values(CATALOG_FILES), SECTIONS_FILE]) copyFileSync(path.join(DATA_DIR, file), path.join(dir, file));
    const sections = readFileSync(path.join(dir, SECTIONS_FILE), "utf8");
    writeFileSync(path.join(dir, SECTIONS_FILE), `${sections.trimEnd()}\nSpring 2027,NOPE 100,01,99999,Made up,3,Main,Lecture,MWF,09:05,09:55,,Staff,undergraduate,no\n`);
    expect(() => loadCatalogFromDisk(dir)).toThrow("CRN 99999 is for NOPE 100");
  });

  test("course credits and attributes are read for math", () => {
    const [course] = parseCourses(SAMPLE_COURSES_CSV.replace("BFIN 322,BFIN,322,Intermediate Finance,3,3,3", "BFIN 322,BFIN,322,Intermediate Finance,1-3,1,3"));
    expect([course.creditsText, course.creditsMin, course.creditsMax]).toEqual(["1-3", 1, 3]);
  });
});

describe("the real files", () => {
  loadRealCatalogBeforeTests();

  test("load with no problems: every requirement and section course is in courses.csv", () => {
    const c = realCatalog();
    expect(c.courses).toHaveLength(3891);
    expect(c.sections).toHaveLength(2206); // sections (CRNs), not rows
    expect(c.programs.map((p) => p.id)).toContain("CON_FINC");
  });

  test("indexes by course code: sections, groups and equivalents are looked up, not searched", () => {
    const c = getCatalog();
    expect(c.sectionsByCourse.get("ACCT 260")!.length).toBe(6);
    expect(c.groupsByProgram.get("MAJ_ACCT")!.map((g) => g.groupId)).toEqual(["req", "elec"]);
    expect(c.equivalentsOf.get("BMIS 331")).toEqual(["BMIS 301"]);
  });

  test("students see main campus undergraduate sections by default, Florence only when they choose it", () => {
    const all = getCatalog().sectionsByCourse.get("VART 202")!;
    expect(all.every((s) => s.campus === "Florence")).toBe(true);
    expect(sectionsFor("VART 202")).toEqual([]);
    expect(sectionsFor("VART 202", true).length).toBeGreaterThan(0);
    expect(sectionsFor("ACCT 260").every((s) => s.campus === "Main" && s.level === "undergraduate")).toBe(true);
  });

  test("the course search finds by code or title", () => {
    expect(searchCourses("phil 201")[0].code).toBe("PHIL 201");
    expect(searchCourses("philosophy of human nature").map((c) => c.code)).toContain("PHIL 201");
  });
});
