import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { HOLIDAY_FAILURE_MESSAGES, SERVER_UNREACHABLE_MESSAGE } from "@/lib/holidays";
import HolidaysInTerm from "./HolidaysInTerm";

/** Makes the browser's fetch (to the app's /api/holidays route) answer like this. */
function fakeRoute(impl: () => Promise<Response>) {
  const fn = vi.fn(impl);
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const holidays = [
  { date: "2027-01-01", name: "New Year's Day" }, // before Spring 2027 starts
  { date: "2027-01-18", name: "Martin Luther King, Jr. Day" },
  { date: "2027-02-15", name: "Washington's Birthday" },
  { date: "2027-05-31", name: "Memorial Day" }, // after it ends
];

describe("holidays during the term", () => {
  test("asks the app's route for the term's year and lists only holidays inside the term", async () => {
    const fetch = fakeRoute(async () => Response.json({ holidays }));
    render(<HolidaysInTerm term="Spring 2027" />);
    expect(screen.getByText("Holidays during Spring 2027")).toBeDefined();
    expect(screen.getByText("Checking for holidays…")).toBeDefined();
    expect(await screen.findByText("Martin Luther King, Jr. Day")).toBeDefined();
    expect(screen.getByText("Washington's Birthday")).toBeDefined();
    expect(screen.getByText("Mon, Jan 18")).toBeDefined();
    expect(screen.queryByText("New Year's Day")).toBeNull();
    expect(screen.queryByText("Memorial Day")).toBeNull();
    expect(fetch).toHaveBeenCalledWith("/api/holidays?year=2027");
  });

  test("says so when no holidays fall in the term", async () => {
    fakeRoute(async () => Response.json({ holidays: [{ date: "2027-12-25", name: "Christmas Day" }] }));
    render(<HolidaysInTerm term="Spring 2027" />);
    expect(await screen.findByText("No public holidays fall during this term.")).toBeDefined();
  });

  for (const kind of ["down", "slow", "unexpected"] as const) {
    test(`shows the route's message when the holiday API is ${kind}`, async () => {
      fakeRoute(async () => Response.json({ error: HOLIDAY_FAILURE_MESSAGES[kind], kind }, { status: kind === "slow" ? 504 : 502 }));
      render(<HolidaysInTerm term="Spring 2027" />);
      expect(await screen.findByText(HOLIDAY_FAILURE_MESSAGES[kind])).toBeDefined();
    });
  }

  test("a reply without a holiday list shows the 'unexpected' message", async () => {
    fakeRoute(async () => Response.json({ something: "else" }));
    render(<HolidaysInTerm term="Spring 2027" />);
    expect(await screen.findByText(HOLIDAY_FAILURE_MESSAGES.unexpected)).toBeDefined();
  });

  test("can't reach the app's server: says to check the connection", async () => {
    fakeRoute(async () => {
      throw new TypeError("Failed to fetch");
    });
    render(<HolidaysInTerm term="Spring 2027" />);
    expect(await screen.findByText(SERVER_UNREACHABLE_MESSAGE)).toBeDefined();
  });

  test("Try again asks again and shows the holidays once it works", async () => {
    const fetch = fakeRoute(async () => Response.json({ error: HOLIDAY_FAILURE_MESSAGES.down, kind: "down" }, { status: 502 }));
    render(<HolidaysInTerm term="Spring 2027" />);
    await screen.findByText(HOLIDAY_FAILURE_MESSAGES.down);
    fetch.mockImplementation(async () => Response.json({ holidays }));
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Martin Luther King, Jr. Day")).toBeDefined();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test("a term without dates shows nothing", () => {
    fakeRoute(async () => Response.json({ holidays }));
    const { container } = render(<HolidaysInTerm term="Fall 2030" />);
    expect(container.textContent).toBe("");
  });
});
