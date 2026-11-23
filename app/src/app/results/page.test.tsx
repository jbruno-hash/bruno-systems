import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { PRESETS } from "@/lib/limits";
import { __resetStoreForTests, updateData } from "@/state/store";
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
    expect(screen.getByTestId("fit-count").textContent).toBe("4 schedules fit");
  });

  test("with no limits, more schedules fit", () => {
    finishSetup(FIVE, []);
    render(<ResultsPage />);
    expect(screen.getByTestId("fit-count").textContent).toBe("10 schedules fit");
  });

  test("shows the best schedule on the calendar", () => {
    finishSetup();
    render(<ResultsPage />);
    expect(screen.getByRole("group", { name: "Weekly calendar" })).toBeDefined();
    expect(screen.getByLabelText("BMIS 445-01, Wed 6:00 PM–8:30 PM")).toBeDefined();
  });
});
