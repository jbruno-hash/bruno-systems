import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { DEFAULT_DATA, manualCoursesKey } from "./appData";
import { type MemoryBackend, memoryBackend } from "./memoryBackend";
import {
  __resetStoreForTests,
  __setBackendForTests,
  getData,
  loadForUser,
  resetData,
  signedOut,
  updateData,
  useAppData,
  useStoreStatus,
  whenSaved,
} from "./store";

function ShowYear() {
  const data = useAppData();
  return <p>Year: {data.profile.year || "not set"}</p>;
}

function ShowStatus() {
  const status = useStoreStatus();
  return <p>Status: {status.load}</p>;
}

let db: MemoryBackend;

beforeEach(() => {
  localStorage.clear();
  __resetStoreForTests();
  db = memoryBackend();
  __setBackendForTests(db);
});
afterEach(cleanup);

/** Like reloading the page and signing in again: the in-memory copy is gone. */
async function reload(userId: string) {
  await whenSaved();
  __resetStoreForTests();
  __setBackendForTests(db);
  await loadForUser(userId);
}

describe("store", () => {
  test("before anyone signs in, changes stay in memory and nothing is saved", async () => {
    updateData({ wizardStep: 4 });
    await whenSaved();
    expect(getData().wizardStep).toBe(4);
    expect(db.saves).toBe(0);
  });

  test("a signed-in student's changes are saved and come back after a reload", async () => {
    await loadForUser("student-1");
    updateData((d) => ({ profile: { ...d.profile, year: "Junior" }, wizardStep: 4 }));
    await reload("student-1");
    expect(getData().profile.year).toBe("Junior");
    expect(getData().wizardStep).toBe(4);
  });

  test("each student sees only their own data", async () => {
    await loadForUser("student-1");
    updateData({ wizardStep: 4 });
    await whenSaved();
    await loadForUser("student-2");
    expect(getData().wizardStep).toBe(1);
  });

  test("hand-added courses stay in this browser, one list per student", async () => {
    await loadForUser("student-1");
    updateData({ manualCourses: ["BFIN 322"] });
    expect(JSON.parse(localStorage.getItem(manualCoursesKey("student-1"))!)).toEqual(["BFIN 322"]);
    await reload("student-1");
    expect(getData().manualCourses).toEqual(["BFIN 322"]);
    await loadForUser("student-2");
    expect(getData().manualCourses).toEqual([]);
  });

  test("Start over clears everything", async () => {
    await loadForUser("student-1");
    updateData({ wizardStep: 4, taken: ["engl-101"], manualCourses: ["BFIN 322"] });
    resetData();
    expect(getData()).toEqual(DEFAULT_DATA);
    await reload("student-1");
    expect(getData()).toEqual(DEFAULT_DATA);
    expect(localStorage.getItem(manualCoursesKey("student-1"))).toBeNull();
  });

  test("signing out forgets the data in memory but keeps it saved", async () => {
    await loadForUser("student-1");
    updateData({ wizardStep: 3 });
    await whenSaved();
    signedOut();
    expect(getData()).toEqual(DEFAULT_DATA);
    await loadForUser("student-1");
    expect(getData().wizardStep).toBe(3);
  });

  test("a failed load is reported instead of showing an empty schedule", async () => {
    __setBackendForTests({ ...db, load: () => Promise.reject(new Error("Couldn't read your profile: offline")) });
    render(<ShowStatus />);
    await act(() => loadForUser("student-1"));
    expect(screen.getByText("Status: error")).toBeDefined();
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
