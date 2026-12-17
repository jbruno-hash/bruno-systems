import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { sectionsFor } from "@/data/catalog";
import { PRESETS } from "@/lib/limits";
import WeekCalendar, { blocksOf, layoutDay, visibleRange } from "./WeekCalendar";

afterEach(cleanup);

const [before9, finishBy530] = PRESETS;
const section = (code: string, id: string) => sectionsFor(code).find((s) => s.sectionId === id)!;
const bfin322_02 = section("BFIN 322", "02"); // MWF 10:00–10:50 AM
const econ355_02 = section("ECON 355", "02"); // TR 10:50 AM–12:05 PM
const bmis445 = section("BMIS 445", "01"); // W 6:00–8:30 PM

describe("visibleRange", () => {
  test("8 AM to 9 PM by default", () => {
    expect(visibleRange([bfin322_02])).toEqual({ start: 480, end: 1260 });
  });

  test("stretches for a 7:30 AM class", () => {
    expect(visibleRange([section("BFIN 324", "01")]).start).toBe(420);
  });
});

describe("layoutDay", () => {
  // One calendar block per meeting; each of these sections meets at one time.
  const [bfin322_03] = blocksOf([section("BFIN 322", "03")]); // TR 1:15–2:30 PM
  const [bfin423_01] = blocksOf([section("BFIN 423", "01")]); // TR 1:15–2:30 PM
  const [bmis301_02] = blocksOf([section("BMIS 301", "02")]); // TR 2:40–3:55 PM

  test("classes that don't overlap get the full width", () => {
    const slots = layoutDay([bfin322_03, bmis301_02]);
    expect(slots.get(bfin322_03)).toEqual({ col: 0, cols: 1 });
    expect(slots.get(bmis301_02)).toEqual({ col: 0, cols: 1 });
  });

  test("two overlapping classes split the width; a later class is full width again", () => {
    const slots = layoutDay([bmis301_02, bfin423_01, bfin322_03]);
    expect(slots.get(bfin322_03)!.cols).toBe(2);
    expect(slots.get(bfin423_01)!.cols).toBe(2);
    expect(new Set([slots.get(bfin322_03)!.col, slots.get(bfin423_01)!.col])).toEqual(new Set([0, 1]));
    expect(slots.get(bmis301_02)).toEqual({ col: 0, cols: 1 });
  });
});

describe("WeekCalendar", () => {
  test("draws each class on each of its days", () => {
    render(<WeekCalendar sections={[bfin322_02, econ355_02]} limits={[]} courseOrder={["BFIN 322", "ECON 355"]} />);
    expect(screen.getAllByTestId("class-block")).toHaveLength(5); // MWF + TR
    expect(within(screen.getByTestId("day-M")).getByLabelText("BFIN 322-02, Mon 10:00 AM–10:50 AM")).toBeDefined();
    expect(within(screen.getByTestId("day-R")).getByLabelText("ECON 355-02, Thu 10:50 AM–12:05 PM")).toBeDefined();
    expect(within(screen.getByTestId("day-T")).queryByLabelText(/BFIN 322/)).toBeNull();
  });

  test("places blocks by time: 10:00 AM is 2 hours below 8 AM", () => {
    render(<WeekCalendar sections={[bfin322_02]} limits={[]} courseOrder={["BFIN 322"]} />);
    const block = within(screen.getByTestId("day-M")).getByTestId("class-block");
    expect(block.style.top).toBe("96px");
    expect(block.style.height).toBe("40px"); // 50 minutes
  });

  test("each course keeps its own color", () => {
    render(<WeekCalendar sections={[bfin322_02, econ355_02]} limits={[]} courseOrder={["BFIN 322", "ECON 355"]} />);
    const [mon] = within(screen.getByTestId("day-M")).getAllByTestId("class-block");
    const [tue] = within(screen.getByTestId("day-T")).getAllByTestId("class-block");
    expect(mon.style.background).not.toBe(tue.style.background);
  });

  test("shades hard limits and soft preferences on every day they cover, with a legend", () => {
    render(<WeekCalendar sections={[bfin322_02]} limits={[before9, finishBy530]} courseOrder={["BFIN 322"]} />);
    expect(screen.getAllByTestId("hard-shade")).toHaveLength(5);
    expect(screen.getAllByTestId("soft-shade")).toHaveLength(5);
    expect(screen.getByText("Never: No classes before 9:00 AM")).toBeDefined();
    expect(screen.getByText("Prefer: Prefer to finish by 5:30 PM")).toBeDefined();
  });

  test("outlines a class that misses a soft preference", () => {
    render(<WeekCalendar sections={[bfin322_02, bmis445]} limits={[finishBy530]} courseOrder={["BFIN 322", "BMIS 445"]} />);
    expect(screen.getByLabelText("BMIS 445-01, Wed 6:00 PM–8:30 PM").className).toContain("outline-warn");
    expect(screen.getByLabelText("BFIN 322-02, Wed 10:00 AM–10:50 AM").className).not.toContain("outline-warn");
  });

  test("marks a course's only section that breaks a hard limit (Only section offered)", () => {
    render(<WeekCalendar sections={[bfin322_02, section("BFIN 324", "01")]} limits={[before9]} courseOrder={["BFIN 322", "BFIN 324"]} />);
    const block = screen.getByLabelText("BFIN 324-01, Tue 7:30 AM–8:45 AM");
    expect(block.textContent).toContain("* Only section offered");
    expect(block.className).toContain("outline-bad");
    expect(screen.getByLabelText("BFIN 322-02, Mon 10:00 AM–10:50 AM").textContent).not.toContain("Only section");
  });

  test("an only section that breaks no hard limit is not marked", () => {
    render(<WeekCalendar sections={[bmis445]} limits={[before9]} courseOrder={["BMIS 445"]} />);
    expect(screen.queryByText("* Only section offered")).toBeNull();
  });

  test("overlapping classes sit side by side with a red outline (S3-10)", () => {
    const a = section("BFIN 322", "03");
    const b = section("BFIN 423", "01");
    render(<WeekCalendar sections={[a, b, bfin322_02]} limits={[]} courseOrder={["BFIN 322", "BFIN 423"]} />);
    const left = screen.getByLabelText("BFIN 322-03, Tue 1:15 PM–2:30 PM");
    const right = screen.getByLabelText("BFIN 423-01, Tue 1:15 PM–2:30 PM");
    expect(left.className).toContain("outline-bad");
    expect(right.className).toContain("outline-bad");
    expect(left.style.width).toBe("calc(50% - 4px)");
    expect(left.style.left).not.toBe(right.style.left);
    expect(left.textContent).toContain("Overlap");
    const alone = screen.getByLabelText("BFIN 322-02, Mon 10:00 AM–10:50 AM");
    expect(alone.className).not.toContain("outline-bad");
    expect(alone.style.width).toBe("");
  });
});

describe("what a class box shows", () => {
  test("course code, section and time, but no building or room, on 50- and 75-minute boxes alike", () => {
    render(<WeekCalendar sections={[bfin322_02, econ355_02]} limits={[]} courseOrder={["BFIN 322", "ECON 355"]} />);
    for (const label of ["BFIN 322-02, Mon 10:00 AM–10:50 AM", "ECON 355-02, Tue 10:50 AM–12:05 PM"]) {
      const box = screen.getByLabelText(label);
      const { location } = (label.startsWith("BFIN") ? bfin322_02 : econ355_02).meetings[0];
      expect(location).not.toBe("");
      expect(box.textContent).not.toContain(location);
    }
    const bfin = screen.getByLabelText("BFIN 322-02, Mon 10:00 AM–10:50 AM");
    expect(bfin.textContent).toContain("BFIN 322");
    expect(bfin.textContent).toContain("02 · 10:00–10:50 AM"); // wide box: one line
    expect(bfin.textContent).toContain("10:00–10:50"); // narrow box: section and time on their own lines
  });

  test("the hover text keeps the location and instructor, even on an overlapping class", () => {
    const a = section("BFIN 322", "03");
    const b = section("BFIN 423", "01");
    render(<WeekCalendar sections={[a, b]} limits={[]} courseOrder={["BFIN 322", "BFIN 423"]} />);
    const title = screen.getByLabelText("BFIN 322-03, Tue 1:15 PM–2:30 PM").title;
    expect(title.split("\n")).toEqual(["Overlaps another class", "BFIN 322-03 · 1:15 PM–2:30 PM", a.instructor, a.meetings[0].location]);
  });
});
