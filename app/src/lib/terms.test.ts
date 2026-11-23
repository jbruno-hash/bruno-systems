import { describe, expect, test } from "vitest";
import {
  CURRENT_TERM,
  GRADUATION_TERMS,
  NEXT_TERM,
  graduationLabel,
  isValidGraduationTerm,
  termIndex,
  termsLeft,
} from "./terms";

describe("terms", () => {
  test("current term is Fall 2026 and next term is Spring 2027", () => {
    expect(CURRENT_TERM).toBe("Fall 2026");
    expect(NEXT_TERM).toBe("Spring 2027");
    expect(termIndex(NEXT_TERM) - termIndex(CURRENT_TERM)).toBe(1);
  });

  test("May 2028 graduation leaves 3 terms (Spring 2027, Fall 2027, Spring 2028)", () => {
    expect(termsLeft("Spring 2028")).toBe(3);
  });

  test("other graduation terms", () => {
    expect(termsLeft("Spring 2027")).toBe(1);
    expect(termsLeft("Fall 2027")).toBe(2);
    expect(termsLeft("Fall 2030")).toBe(8);
  });

  test("the current term and earlier terms aren't valid graduation terms", () => {
    expect(isValidGraduationTerm("Fall 2026")).toBe(false);
    expect(isValidGraduationTerm("Spring 2026")).toBe(false);
    expect(isValidGraduationTerm("Spring 2027")).toBe(true);
    expect(termsLeft("Fall 2026")).toBe(0);
    expect(termsLeft("Spring 2026")).toBe(0);
  });

  test("graduation labels use May for spring and Dec for fall", () => {
    expect(graduationLabel("Spring 2028")).toBe("May 2028");
    expect(graduationLabel("Fall 2027")).toBe("Dec 2027");
  });

  test("graduation menu runs Spring 2026 through Fall 2030 in order", () => {
    expect(GRADUATION_TERMS[0]).toBe("Spring 2026");
    expect(GRADUATION_TERMS.at(-1)).toBe("Fall 2030");
    expect(GRADUATION_TERMS).toHaveLength(10);
    expect(GRADUATION_TERMS).toContain("Spring 2028");
  });
});
