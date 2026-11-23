import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { __resetStoreForTests, updateData } from "@/state/store";
import Home from "./page";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => {
  localStorage.clear();
  __resetStoreForTests();
  router.replace.mockClear();
});
afterEach(cleanup);

test("home page shows the app title", () => {
  render(<Home />);
  expect(screen.getByRole("heading", { level: 1, name: "My Schedule · Planning Spring 2027" })).toBeDefined();
});

test("sends a new student to setup", () => {
  render(<Home />);
  expect(router.replace).toHaveBeenCalledWith("/setup");
});

test("sends a student who finished setup to their schedules", () => {
  updateData({ setupDone: true });
  render(<Home />);
  expect(router.replace).toHaveBeenCalledWith("/results");
});
