import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { PRESETS } from "@/lib/limits";
import { __resetStoreForTests, updateData } from "@/state/store";
import ResultsPage from "./page";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => {
  localStorage.clear();
  __resetStoreForTests();
  router.replace.mockClear();
});
afterEach(cleanup);

test("unfinished setup is sent back to setup (design/flow.md)", () => {
  render(<ResultsPage />);
  expect(router.replace).toHaveBeenCalledWith("/setup");
});

test("finished setup shows the picked courses, credits, and limits", () => {
  updateData({
    setupDone: true,
    plan: { creditTarget: 15, pickedCourseCodes: ["BFIN 322", "BMIS 445"] },
    limits: PRESETS,
  });
  render(<ResultsPage />);
  expect(router.replace).not.toHaveBeenCalled();
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Your schedules for Spring 2027");
  expect(screen.getByText(/6 of 15 credits/)).toBeDefined();
  expect(screen.getByText("BFIN 322")).toBeDefined();
  expect(screen.getByText("Never: No classes before 9:00 AM")).toBeDefined();
  expect(screen.getByText("Prefer: Prefer to finish by 5:30 PM")).toBeDefined();
});
