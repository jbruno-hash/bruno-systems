import { describe, expect, test } from "vitest";
import {
  blocksOverlap,
  dayLetters,
  daysText,
  formatTime,
  rangesOverlap,
  sharesDay,
  toMinutes,
  type TimeBlock,
} from "./time";

describe("toMinutes", () => {
  test("morning, noon, afternoon, and midnight", () => {
    expect(toMinutes("8:00 AM")).toBe(480);
    expect(toMinutes("10:50 AM")).toBe(650);
    expect(toMinutes("12:05 PM")).toBe(725);
    expect(toMinutes("6:00 PM")).toBe(1080);
    expect(toMinutes("8:30 PM")).toBe(1230);
    expect(toMinutes("12:00 AM")).toBe(0);
    expect(toMinutes("11:59 PM")).toBe(1439);
  });

  test("rejects times without AM/PM or that aren't real", () => {
    expect(() => toMinutes("8:00")).toThrow();
    expect(() => toMinutes("13:00 PM")).toThrow();
    expect(() => toMinutes("9:75 AM")).toThrow();
  });
});

describe("formatTime", () => {
  test("turns minutes back into spec-style times", () => {
    expect(formatTime(480)).toBe("8:00 AM");
    expect(formatTime(725)).toBe("12:05 PM");
    expect(formatTime(1230)).toBe("8:30 PM");
    expect(formatTime(0)).toBe("12:00 AM");
    expect(formatTime(720)).toBe("12:00 PM");
  });

  test("round-trips with toMinutes", () => {
    for (const t of ["7:30 AM", "10:50 AM", "12:05 PM", "5:45 PM", "11:59 PM"]) {
      expect(formatTime(toMinutes(t))).toBe(t);
    }
  });
});

describe("days", () => {
  test("splits and names days", () => {
    expect(dayLetters("MWF")).toEqual(["M", "W", "F"]);
    expect(daysText("TR")).toBe("Tue, Thu");
    expect(daysText("W")).toBe("Wed");
    expect(daysText("MTWRF")).toBe("Mon–Fri");
    expect(() => dayLetters("MX")).toThrow();
  });

  test("sharesDay", () => {
    expect(sharesDay("MWF", "W")).toBe(true); // BMIS 445 meets Wednesday
    expect(sharesDay("MW", "MWF")).toBe(true);
    expect(sharesDay("MWF", "TR")).toBe(false);
  });
});

describe("rangesOverlap", () => {
  test("10:50 AM–12:05 PM overlaps 11:00–11:50 AM", () => {
    expect(rangesOverlap("10:50 AM", "12:05 PM", "11:00 AM", "11:50 AM")).toBe(true);
  });

  test("ranges that only touch don't overlap", () => {
    expect(rangesOverlap("1:15 PM", "2:30 PM", "2:30 PM", "3:45 PM")).toBe(false);
  });

  test("separate ranges don't overlap", () => {
    expect(rangesOverlap("1:15 PM", "2:30 PM", "2:40 PM", "3:55 PM")).toBe(false);
  });
});

describe("blocksOverlap with sample sections and limits", () => {
  const bfin322_01: TimeBlock = { days: "MWF", startTime: "8:00 AM", endTime: "8:50 AM" };
  const econ355_01: TimeBlock = { days: "MWF", startTime: "8:00 AM", endTime: "8:50 AM" };
  const econ355_02: TimeBlock = { days: "TR", startTime: "10:50 AM", endTime: "12:05 PM" };
  const bfin324_01: TimeBlock = { days: "TR", startTime: "7:30 AM", endTime: "8:45 AM" };
  const bmis445_01: TimeBlock = { days: "W", startTime: "6:00 PM", endTime: "8:30 PM" };
  const bmis301_01: TimeBlock = { days: "MWF", startTime: "9:00 AM", endTime: "9:50 AM" };

  const noClassesBefore9: TimeBlock = { days: "MTWRF", startTime: "12:00 AM", endTime: "9:00 AM" };
  const finishBy530: TimeBlock = { days: "MTWRF", startTime: "5:30 PM", endTime: "11:59 PM" };

  test("same days and same time overlap", () => {
    expect(blocksOverlap(bfin322_01, econ355_01)).toBe(true);
  });

  test("same time on different days don't overlap", () => {
    expect(blocksOverlap(bfin322_01, econ355_02)).toBe(false);
  });

  test("BFIN 324 at 7:30 AM breaks 'No classes before 9:00 AM'", () => {
    expect(blocksOverlap(bfin324_01, noClassesBefore9)).toBe(true);
  });

  test("a class starting exactly at 9:00 AM doesn't break it", () => {
    expect(blocksOverlap(bmis301_01, noClassesBefore9)).toBe(false);
  });

  test("BMIS 445 W 6:00–8:30 PM misses 'Prefer to finish by 5:30 PM'", () => {
    expect(blocksOverlap(bmis445_01, finishBy530)).toBe(true);
  });
});
