import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { __resetStoreForTests, getData, updateData } from "@/state/store";
import SetupPage from "./page";

beforeEach(() => {
  localStorage.clear();
  __resetStoreForTests();
});
afterEach(cleanup);

const heading = () => screen.getByRole("heading", { level: 1 }).textContent;
const click = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));

describe("setup wizard shell", () => {
  test("starts on step 1 of 5 with Back hidden", () => {
    render(<SetupPage />);
    expect(screen.getByText("Step 1 of 5")).toBeDefined();
    expect(heading()).toBe("Your year and graduation");
    expect(screen.getByRole("button", { name: /Back/ }).className).toContain("invisible");
  });

  test("Next and Back move through the five steps in the spec's order", () => {
    render(<SetupPage />);
    const titles = [heading()];
    for (let i = 0; i < 4; i++) {
      click(/^Next →$/);
      titles.push(heading());
    }
    expect(titles).toEqual([
      "Your year and graduation",
      "Your program",
      "Check off what you've taken",
      "Pick next term's courses",
      "When can you be in class?",
    ]);
    expect(screen.getByRole("button", { name: /Build my schedule/ })).toBeDefined();

    click(/Back/);
    expect(heading()).toBe("Pick next term's courses");
  });

  test("the current step is saved, so a refresh keeps your place", () => {
    render(<SetupPage />);
    click(/^Next →$/);
    click(/^Next →$/);
    expect(getData().wizardStep).toBe(3);
    cleanup();
    __resetStoreForTests(); // like reloading the page
    render(<SetupPage />);
    expect(screen.getByText("Step 3 of 5")).toBeDefined();
  });

  test("earlier steps can be clicked; later steps can't", () => {
    updateData({ wizardStep: 3 });
    render(<SetupPage />);
    expect((screen.getByRole("button", { name: /5\. Limits/ }) as HTMLButtonElement).disabled).toBe(true);
    click(/1\. Year/);
    expect(heading()).toBe("Your year and graduation");
  });
});
