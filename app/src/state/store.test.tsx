import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { DEFAULT_DATA, STORAGE_KEY } from "./appData";
import { __resetStoreForTests, getData, resetData, updateData, useAppData } from "./store";

function ShowYear() {
  const data = useAppData();
  return <p>Year: {data.profile.year || "not set"}</p>;
}

beforeEach(() => {
  localStorage.clear();
  __resetStoreForTests();
});
afterEach(cleanup);

describe("store", () => {
  test("changes are saved to localStorage", () => {
    updateData((d) => ({ profile: { ...d.profile, year: "Junior" } }));
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).profile.year).toBe("Junior");
  });

  test("saved data is still there after a page refresh", () => {
    updateData({ wizardStep: 4 });
    __resetStoreForTests(); // like reloading the page: the in-memory copy is gone
    expect(getData().wizardStep).toBe(4);
  });

  test("Start over clears everything", () => {
    updateData({ wizardStep: 4, taken: ["engl-101"] });
    resetData();
    expect(getData()).toEqual(DEFAULT_DATA);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  test("components redraw when the data changes", () => {
    render(<ShowYear />);
    expect(screen.getByText("Year: not set")).toBeDefined();
    act(() => updateData((d) => ({ profile: { ...d.profile, year: "Senior" } })));
    expect(screen.getByText("Year: Senior")).toBeDefined();
    act(() => resetData());
    expect(screen.getByText("Year: not set")).toBeDefined();
  });
});
