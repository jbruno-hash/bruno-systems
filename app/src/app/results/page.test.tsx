import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PRESETS, makeLimit } from "@/lib/limits";
import { __resetStoreForTests, getData, updateData } from "@/state/store";
import ResultsPage from "./page";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => {
  localStorage.clear();
  __resetStoreForTests();
  router.push.mockClear();
  router.replace.mockClear();
});
afterEach(cleanup);

const FIVE = ["BFIN 322", "ECON 355", "BMIS 445", "OPER 340", "BMIS 301"];

/** A student who finished setup with the five sample courses and both preset limits. */
function finishSetup(pickedCourseCodes = FIVE, limits = PRESETS) {
  updateData({ setupDone: true, plan: { creditTarget: 15, pickedCourseCodes }, limits });
}

describe("results page", () => {
  test("unfinished setup is sent back to setup (design/flow.md)", () => {
    render(<ResultsPage />);
    expect(router.replace).toHaveBeenCalledWith("/setup");
  });

  test("shows a summary of courses, credits, and limits", () => {
    finishSetup();
    render(<ResultsPage />);
    expect(router.replace).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Your schedules for Spring 2027");
    expect(screen.getByTestId("summary").textContent).toBe(
      "5 courses · 15 of 15 credits · Never: No classes before 9:00 AM · Prefer: Prefer to finish by 5:30 PM",
    );
  });

  test("builds the schedules from the saved courses and limits", () => {
    finishSetup();
    render(<ResultsPage />);
    expect(screen.getByTestId("fit-count").textContent).toBe("4 schedules fit, best first");
  });

  test("with no limits, more schedules fit", () => {
    finishSetup(FIVE, []);
    render(<ResultsPage />);
    expect(screen.getByTestId("fit-count").textContent).toBe("10 schedules fit, best first");
  });

  test("shows the best schedule on the calendar", () => {
    finishSetup();
    render(<ResultsPage />);
    expect(screen.getByRole("group", { name: "Weekly calendar" })).toBeDefined();
    expect(screen.getByLabelText("BMIS 445-01, Wed 6:00 PM–8:30 PM")).toBeDefined();
  });
});

describe("stepping through schedules (S3-7, S3-9)", () => {
  const heading = () => screen.getByRole("heading", { level: 2 }).textContent;
  const prev = () => screen.getByRole("button", { name: "Previous schedule" }) as HTMLButtonElement;
  const next = () => screen.getByRole("button", { name: "Next schedule" }) as HTMLButtonElement;

  test("arrows step through the schedules and show Schedule n of total", () => {
    finishSetup(FIVE, []);
    render(<ResultsPage />);
    expect(heading()).toBe("Schedule 1 of 10");
    expect(prev().disabled).toBe(true);
    fireEvent.click(next());
    expect(heading()).toBe("Schedule 2 of 10");
    fireEvent.click(prev());
    expect(heading()).toBe("Schedule 1 of 10");
    for (let i = 0; i < 9; i++) fireEvent.click(next());
    expect(heading()).toBe("Schedule 10 of 10");
    expect(next().disabled).toBe(true);
  });

  test("the calendar changes with the arrows", () => {
    finishSetup(FIVE, []);
    render(<ResultsPage />);
    const blocks = () => screen.getAllByTestId("class-block").map((b) => b.getAttribute("aria-label")).join("|");
    const first = blocks();
    fireEvent.click(next());
    expect(blocks()).not.toBe(first);
  });

  test("each schedule shows which preferences it misses (S3-7)", () => {
    finishSetup(); // every schedule has BMIS 445 until 8:30 PM
    render(<ResultsPage />);
    expect(screen.getByTestId("badge").textContent).toBe("Meets 0 of 1 preference");
    expect(screen.getByRole("list", { name: "Missed preferences" }).textContent).toBe(
      "Misses “Prefer to finish by 5:30 PM”: BMIS 445-01 runs until 8:30 PM on Wed",
    );
  });

  test("schedules are best first: the first meets more preferences than the last", () => {
    const noFridays = makeLimit("soft", "F", "12:00 AM", "11:59 PM");
    finishSetup(["BFIN 322", "BFIN 422"], [noFridays]); // BFIN 322-03 + BFIN 422-02 are both Tue/Thu
    render(<ResultsPage />);
    expect(screen.getByTestId("badge").textContent).toBe("Meets 1 of 1 preference");
    const total = Number(heading()!.split(" of ")[1]);
    for (let i = 1; i < total; i++) fireEvent.click(next());
    expect(screen.getByTestId("badge").textContent).toBe("Meets 0 of 1 preference");
  });

  test("one schedule is shown without ranking", () => {
    finishSetup(["BMIS 445", "OPER 340"], []);
    render(<ResultsPage />);
    expect(heading()).toBe("Schedule 1 of 1");
    expect(screen.getByText("Only one schedule fits, so there's nothing to rank.")).toBeDefined();
    expect(prev().disabled && next().disabled).toBe(true);
  });
});

describe("no schedule fits (S3-8)", () => {
  test("names the course and limit that conflict", () => {
    finishSetup(["BFIN 322", "BFIN 324"]); // BFIN 324's only section is TR 7:30 AM
    render(<ResultsPage />);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("No schedule fits your hard limits");
    expect(alert.textContent).toContain("BFIN 324's only section breaks “No classes before 9:00 AM”.");
    expect(screen.queryByRole("group", { name: "Weekly calendar" })).toBeNull();
    expect(screen.queryByTestId("fit-count")).toBeNull();
  });

  test("Change courses opens setup at step 4", () => {
    finishSetup(["BFIN 322", "BFIN 324"]);
    render(<ResultsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Change courses" }));
    expect(getData().wizardStep).toBe(4);
    expect(router.push).toHaveBeenCalledWith("/setup");
  });

  test("Change time limits opens setup at step 5", () => {
    finishSetup(["BFIN 322", "BFIN 324"]);
    render(<ResultsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Change time limits" }));
    expect(getData().wizardStep).toBe(5);
    expect(router.push).toHaveBeenCalledWith("/setup");
  });
});
