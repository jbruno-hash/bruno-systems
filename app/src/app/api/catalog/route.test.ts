// @vitest-environment node
// Runs like the server does, reading the real CSV files from data/gonzaga_business_data.
import { describe, expect, test, vi } from "vitest";
import type { CatalogData } from "@/data/catalog";
import * as disk from "@/data/loadFromDisk";
import { GET } from "./route";

describe("GET /api/catalog", () => {
  test("a broken data file answers 500 with the problems, not half-right data", async () => {
    const spy = vi.spyOn(disk, "loadCatalogFromDisk").mockImplementationOnce(() => {
      throw new Error("The course data has 1 problem(s):\n- sections file: CRN 1 is for NOPE 100, which isn't in courses.csv");
    });
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    const response = await GET();
    expect(response.status).toBe(500);
    expect((await response.json()).error).toContain("NOPE 100");
    spy.mockRestore();
  });

  test("sends every course, program, requirement group, rule, equivalent and section", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toContain("max-age");
    const data = (await response.json()) as CatalogData;
    expect(data.courses).toHaveLength(3891);
    expect(data.sections).toHaveLength(2206);
    expect(data.sectionsTerm).toBe("Spring 2027");
    expect(data.programs.length).toBe(23);
    expect(data.rules.length).toBe(12);
    // Course descriptions are left out to keep the download small.
    expect(Object.keys(data.courses[0])).not.toContain("description");
  });
});
