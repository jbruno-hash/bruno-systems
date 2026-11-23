import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { sectionsFor } from "@/data/sections";
import { PRESETS } from "@/lib/limits";
import WeekCalendar, { visibleRange } from "./WeekCalendar";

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
});
