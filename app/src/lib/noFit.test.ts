import { describe, expect, test } from "vitest";
import { PRESETS, makeLimit } from "./limits";
import { explainNoFit } from "./scheduler";

const [before9, finishBy530] = PRESETS;

describe("explainNoFit (S3-8)", () => {
  test("null when a schedule fits", () => {
    expect(explainNoFit(["BFIN 322", "ECON 355"], [before9])).toBeNull();
    expect(explainNoFit([], [])).toBeNull();
  });

  test("names the course and limit when the only section breaks it", () => {
    const reason = explainNoFit(["BFIN 322", "BFIN 324"], [before9, finishBy530]);
    expect(reason?.text).toBe("BFIN 324's only section breaks “No classes before 9:00 AM”.");
    expect(reason?.courses).toEqual(["BFIN 324"]);
    expect(reason?.limits).toEqual([before9]);
  });

  test("names every limit that blocks a course's sections", () => {
    const morningsOff = makeLimit("hard", "TR", "12:00 AM", "11:59 PM"); // no Tue/Thu at all
    const after10 = makeLimit("hard", "MWF", "10:00 AM", "11:59 PM");
    const reason = explainNoFit(["BFIN 322"], [before9, morningsOff, after10]);
    expect(reason?.text).toBe(
      "Every BFIN 322 section breaks “No classes before 9:00 AM” or “No classes on Tue, Thu” or “No classes after 10:00 AM on Mon, Wed, Fri”.",
    );
  });

  test("names two courses whose allowed sections always overlap", () => {
    // With mornings before 9 and all of Tue/Thu blocked, BFIN 322 can only be 02 (MWF 10:00)
    // and BFIN 422 can only be 01 (MWF 10:00), so they always clash.
    const noTR = makeLimit("hard", "TR", "12:00 AM", "11:59 PM");
    const reason = explainNoFit(["BFIN 322", "BFIN 422"], [before9, noTR]);
    expect(reason?.text).toBe("Every BFIN 322 section you can take overlaps every BFIN 422 section you can take.");
    expect(reason?.courses).toEqual(["BFIN 322", "BFIN 422"]);
  });

  test("a course with no sections", () => {
    expect(explainNoFit(["BFIN 426"], [])?.text).toBe("BFIN 426 isn't offered next term.");
  });
});
