import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import AppHeader from "./AppHeader";

afterEach(cleanup);

test("the top bar shows the app name and its tagline", () => {
  render(<AppHeader />);
  expect(screen.getByRole("link", { name: "My Schedule" })).toBeDefined();
  expect(screen.getByText("Plan your next term in minutes")).toBeDefined();
});
