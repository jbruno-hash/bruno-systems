import { describe, expect, test } from "vitest";
import { KNOWN_COURSE_CODES, checkManualCode, normalizeCode } from "./manualCourses";

describe("normalizeCode", () => {
  test("cleans up spacing and capitals", () => {
    expect(normalizeCode("bfin322")).toBe("BFIN 322");
    expect(normalizeCode("  BMIS   445 ")).toBe("BMIS 445");
    expect(normalizeCode("bfin 429a")).toBe("BFIN 429A");
  });

  test("rejects things that aren't course codes", () => {
    expect(normalizeCode("")).toBeNull();
    expect(normalizeCode("finance")).toBeNull();
    expect(normalizeCode("BFIN 32")).toBeNull();
  });
});

describe("checkManualCode (S1-8)", () => {
  test("knows the sample sections and every program course", () => {
    expect(KNOWN_COURSE_CODES.has("BFIN 322")).toBe(true); // has sections
    expect(KNOWN_COURSE_CODES.has("MATH 114")).toBe(true); // program course without sections
  });

  test("accepts a known code", () => {
    expect(checkManualCode("econ355", [])).toEqual({ code: "ECON 355" });
  });

  test("explains what's wrong otherwise", () => {
    expect(checkManualCode("hello", [])).toEqual({ error: 'Enter a course code like "BFIN 322".' });
    expect(checkManualCode("CPSC 121", [])).toEqual({ error: "CPSC 121 isn't in the sample course list." });
    expect(checkManualCode("bfin 322", ["BFIN 322"])).toEqual({ error: "BFIN 322 is already on your list." });
  });
});
