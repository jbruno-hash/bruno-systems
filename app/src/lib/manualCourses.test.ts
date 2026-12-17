import { describe, expect, test } from "vitest";
import { checkManualCode, normalizeCode } from "./manualCourses";

describe("normalizeCode", () => {
  test("cleans up spacing and capitals", () => {
    expect(normalizeCode("bfin322")).toBe("BFIN 322");
    expect(normalizeCode("  BMIS   445 ")).toBe("BMIS 445");
    expect(normalizeCode("bfin 429a")).toBe("BFIN 429A");
    expect(normalizeCode("cted1000")).toBe("CTED 1000"); // some real courses have 4-digit numbers
  });

  test("rejects things that aren't course codes", () => {
    expect(normalizeCode("")).toBeNull();
    expect(normalizeCode("finance")).toBeNull();
    expect(normalizeCode("BFIN 32")).toBeNull();
  });
});

describe("checkManualCode (adding any catalog course)", () => {
  test("accepts any course in the catalog, with or without sections", () => {
    expect(checkManualCode("econ355", [])).toEqual({ code: "ECON 355" });
    expect(checkManualCode("MATH 114", [])).toEqual({ code: "MATH 114" }); // no sample sections
  });

  test("explains what's wrong otherwise", () => {
    expect(checkManualCode("hello", [])).toEqual({ error: 'Enter a course code like "PHIL 201", or search by title.' });
    expect(checkManualCode("CPSC 121", [])).toEqual({ error: "CPSC 121 isn't in the Gonzaga course catalog." });
    expect(checkManualCode("bfin 322", ["BFIN 322"])).toEqual({ error: "BFIN 322 is already on your list." });
    expect(checkManualCode("bfin 322", [], ["BFIN 322"])).toEqual({ error: "You've already taken BFIN 322." });
  });
});
