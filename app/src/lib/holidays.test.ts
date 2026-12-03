import { describe, expect, test } from "vitest";
import { classifyFetchError, formatHolidayDate, holidaysBetween, parseHolidays } from "./holidays";

describe("parseHolidays", () => {
  test("keeps only the date and name of each holiday", () => {
    const reply = [
      { date: "2027-01-18", localName: "Martin Luther King, Jr. Day", name: "Martin Luther King, Jr. Day", countryCode: "US", global: true },
      { date: "2027-02-15", localName: "Presidents Day", name: "Washington's Birthday", countryCode: "US", global: true },
    ];
    expect(parseHolidays(reply)).toEqual([
      { date: "2027-01-18", name: "Martin Luther King, Jr. Day" },
      { date: "2027-02-15", name: "Washington's Birthday" },
    ]);
  });

  test("a holiday listed twice (once per group of states) is kept once", () => {
    const reply = [
      { date: "2027-03-26", name: "Good Friday", counties: ["US-CT"] },
      { date: "2027-03-26", name: "Good Friday", counties: ["US-TX"] },
    ];
    expect(parseHolidays(reply)).toEqual([{ date: "2027-03-26", name: "Good Friday" }]);
  });

  test("an empty list is fine", () => {
    expect(parseHolidays([])).toEqual([]);
  });

  test("anything else is unexpected (null)", () => {
    expect(parseHolidays({ holidays: [] })).toBeNull();
    expect(parseHolidays("<html>")).toBeNull();
    expect(parseHolidays(null)).toBeNull();
    expect(parseHolidays([{ countryCode: "US", name: "United States" }])).toBeNull(); // no date
    expect(parseHolidays([{ date: "Jan 18", name: "MLK Day" }])).toBeNull(); // wrong date format
    expect(parseHolidays([{ date: "2027-01-18", name: "" }])).toBeNull(); // no name
    expect(parseHolidays([{ date: "2027-01-18", name: "MLK Day" }, "junk"])).toBeNull();
  });
});

describe("classifyFetchError", () => {
  test("a timeout is slow", () => {
    expect(classifyFetchError(new DOMException("timed out", "TimeoutError"))).toBe("slow");
    expect(classifyFetchError(new DOMException("aborted", "AbortError"))).toBe("slow");
  });

  test("a failed connection is down", () => {
    expect(classifyFetchError(new TypeError("fetch failed"))).toBe("down");
    expect(classifyFetchError("weird")).toBe("down");
  });
});

describe("holidaysBetween", () => {
  const holidays = [
    { date: "2027-05-31", name: "Memorial Day" },
    { date: "2027-01-01", name: "New Year's Day" },
    { date: "2027-01-18", name: "Martin Luther King, Jr. Day" },
    { date: "2027-05-07", name: "Last day" },
  ];

  test("keeps holidays inside the term, first and last day included, in date order", () => {
    expect(holidaysBetween(holidays, "2027-01-12", "2027-05-07").map((h) => h.name)).toEqual(["Martin Luther King, Jr. Day", "Last day"]);
  });
});

describe("formatHolidayDate", () => {
  test("shows a short date without shifting the day", () => {
    expect(formatHolidayDate("2027-01-18")).toBe("Mon, Jan 18");
    expect(formatHolidayDate("2027-01-12", true)).toBe("Jan 12, 2027");
  });
});
