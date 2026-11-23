import { expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import Home from "./page";

test("home page shows the app title", () => {
  render(<Home />);
  expect(
    screen.getByRole("heading", { level: 1, name: "My Schedule · Planning Spring 2027" }),
  ).toBeDefined();
});
