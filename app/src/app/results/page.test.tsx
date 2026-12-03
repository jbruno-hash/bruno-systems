import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { PRESETS, makeLimit } from "@/lib/limits";
import { memoryBackend } from "@/state/memoryBackend";
import { __resetStoreForTests, __setBackendForTests, getData, loadForUser, updateData, whenSaved } from "@/state/store";
import ResultsPage from "./page";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => {
  localStorage.clear();
  __resetStoreForTests();
  router.push.mockClear();
  router.replace.mockClear();
  // The holidays box asks /api/holidays; answer with no holidays (it's tested in HolidaysInTerm.test.tsx).
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ holidays: [] })));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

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

describe("left sidebar (spec Results screen)", () => {
  test("four buttons show the current values", () => {
    finishSetup();
    updateData({ profile: { year: "Junior", graduationTerm: "Spring 2028", major: "Business Administration", concentrations: ["Finance"], minors: [] } });
    render(<ResultsPage />);
    const nav = screen.getByRole("navigation", { name: "Quick edits" });
    expect(within(nav).getAllByRole("button")).toHaveLength(4);
    expect(screen.getByTestId("sidebar-courses").textContent).toBe("5 courses");
    expect(screen.getByTestId("sidebar-credits").textContent).toBe("15 of 15 credits");
    expect(screen.getByTestId("sidebar-requirements").textContent).toMatch(/^\d+ left over 3 terms$/);
    expect(screen.getByTestId("sidebar-preferences").textContent).toBe("1 never · 1 prefer");
  });

  test("each button opens its pop-up; Cancel closes it without changes", () => {
    finishSetup();
    render(<ResultsPage />);
    for (const name of ["Course picker", "Credit total", "Requirements left", "Preferences"]) {
      fireEvent.click(screen.getByRole("button", { name: new RegExp(name) }));
      expect(screen.getByRole("dialog", { name })).toBeDefined();
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
      expect(screen.queryByRole("dialog")).toBeNull();
    }
  });

  test("the sidebar also shows when no schedule fits", () => {
    finishSetup(["BFIN 322", "BFIN 422"], [PRESETS[0], makeLimit("hard", "TR", "12:00 AM", "11:59 PM")]);
    render(<ResultsPage />);
    expect(screen.getByRole("alert")).toBeDefined();
    expect(screen.getByTestId("sidebar-preferences").textContent).toBe("2 never · 0 prefer");
  });
});

/** A Business Administration student with Finance and Business Analytics, graduating May 2028. */
function withProfile() {
  updateData({
    profile: {
      year: "Junior",
      graduationTerm: "Spring 2028",
      major: "Business Administration",
      concentrations: ["Finance", "Business Analytics"],
      minors: [],
    },
  });
}

describe("Course picker pop-up (S3-1 to S3-5, S3-13)", () => {
  const openPicker = () => fireEvent.click(screen.getByRole("button", { name: /Course picker/ }));
  const dialog = () => screen.getByRole("dialog", { name: "Course picker" });
  const save = () => fireEvent.click(within(dialog()).getByRole("button", { name: "Save" }));

  test("shows step 4's form with the saved picks", () => {
    finishSetup();
    withProfile();
    render(<ResultsPage />);
    openPicker();
    expect(within(dialog()).getByTestId("credit-total").textContent).toBe("15 of 15 credits");
    expect(within(within(dialog()).getByRole("list", { name: "Next term" })).getAllByRole("listitem")).toHaveLength(5);
  });

  test("courses not offered next term are marked with a red dot and a key", () => {
    finishSetup();
    withProfile();
    render(<ResultsPage />);
    openPicker();
    expect(within(dialog()).getByTestId("not-offered-key").textContent).toContain("Course not offered next semester");
    const bfin426 = within(dialog()).getByRole("checkbox", { name: /^BFIN 426/ });
    expect(bfin426.closest("label")!.querySelector('[aria-label="Not offered next semester"]')).not.toBeNull();
  });

  test("Cancel throws the edits away", () => {
    finishSetup();
    withProfile();
    render(<ResultsPage />);
    openPicker();
    fireEvent.click(screen.getByRole("button", { name: "Remove BMIS 445 from next term" }));
    expect(within(dialog()).getByTestId("credit-total").textContent).toBe("12 of 15 credits");
    fireEvent.click(within(dialog()).getByRole("button", { name: "Cancel" }));
    expect(screen.getByTestId("sidebar-courses").textContent).toBe("5 courses");
    expect(getData().plan.pickedCourseCodes).toHaveLength(5);
  });

  const alert = () => screen.queryByRole("alertdialog");

  test("Save with credits off target shows an alert on top right away (S3-3)", () => {
    finishSetup();
    withProfile();
    render(<ResultsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Next schedule" }));
    openPicker();
    fireEvent.click(screen.getByRole("button", { name: "Remove BMIS 445 from next term" }));
    save();
    expect(screen.getByRole("alertdialog", { name: "You've picked 12 credits; your target is 15." })).toBeDefined();
    expect(within(dialog()).queryByRole("alert")).toBeNull(); // not at the bottom of the pop-up any more
    expect(getData().plan.pickedCourseCodes).toHaveLength(5); // not saved yet
    fireEvent.click(screen.getByRole("button", { name: "Keep these courses" }));
    expect(alert()).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTestId("sidebar-courses").textContent).toBe("4 courses");
    expect(screen.getByTestId("sidebar-credits").textContent).toBe("12 of 15 credits");
    expect(screen.queryByLabelText(/^BMIS 445-01/)).toBeNull();
    expect(screen.getByRole("heading", { level: 2 }).textContent).toMatch(/^Schedule 1 of /);
  });

  test("Undo puts the courses back to how they were when the pop-up opened", () => {
    finishSetup();
    withProfile();
    render(<ResultsPage />);
    openPicker();
    fireEvent.click(screen.getByRole("button", { name: "Remove BMIS 445 from next term" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove OPER 340 from next term" }));
    save();
    fireEvent.click(within(alert()!).getByRole("button", { name: "Undo" }));
    expect(alert()).toBeNull();
    expect(within(dialog()).getByTestId("credit-total").textContent).toBe("15 of 15 credits");
    expect(within(within(dialog()).getByRole("list", { name: "Next term" })).getAllByRole("listitem")).toHaveLength(5);
  });

  test("Escape closes only the alert, so the student can keep editing", () => {
    finishSetup();
    withProfile();
    render(<ResultsPage />);
    openPicker();
    fireEvent.click(screen.getByRole("button", { name: "Remove BMIS 445 from next term" }));
    save();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(alert()).toBeNull();
    expect(within(dialog()).getByTestId("credit-total").textContent).toBe("12 of 15 credits");
  });

  test("with nothing picked, Save says Pick at least one course (S3-4)", () => {
    finishSetup(["BFIN 322"]);
    updateData({ plan: { creditTarget: 3, pickedCourseCodes: ["BFIN 322"] } });
    withProfile();
    render(<ResultsPage />);
    openPicker();
    fireEvent.click(screen.getByRole("button", { name: "Remove BFIN 322 from next term" }));
    save();
    expect(within(dialog()).getByRole("alert").textContent).toBe("Pick at least one course for next term.");
  });

  test("a course that isn't offered shows an alert on top (S3-5); Remove it takes it out and saves", () => {
    const four = ["BFIN 322", "ECON 355", "BMIS 445", "OPER 340"];
    finishSetup(four);
    updateData({ plan: { creditTarget: 12, pickedCourseCodes: four } });
    withProfile();
    render(<ResultsPage />);
    openPicker();
    fireEvent.click(within(dialog()).getByRole("checkbox", { name: /^BFIN 426/ }));
    fireEvent.change(within(dialog()).getByLabelText("Credit target for Spring 2027"), { target: { value: "15" } });
    save();
    expect(screen.getByRole("alertdialog", { name: "BFIN 426 isn't offered next term." })).toBeDefined();
    expect(getData().plan.pickedCourseCodes).toEqual(four); // the saved data is untouched
    fireEvent.click(screen.getByRole("button", { name: "Remove it" }));
    // Now 12 credits against 15, so the credit alert comes next.
    expect(screen.getByRole("alertdialog", { name: "You've picked 12 credits; your target is 15." })).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Keep these courses" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(getData().plan).toEqual({ creditTarget: 15, pickedCourseCodes: four });
  });

  test("Undo on the not-offered alert puts the courses back", () => {
    const four = ["BFIN 322", "ECON 355", "BMIS 445", "OPER 340"];
    finishSetup(four);
    updateData({ plan: { creditTarget: 12, pickedCourseCodes: four } });
    withProfile();
    render(<ResultsPage />);
    openPicker();
    fireEvent.click(within(dialog()).getByRole("checkbox", { name: /^BFIN 426/ }));
    fireEvent.change(within(dialog()).getByLabelText("Credit target for Spring 2027"), { target: { value: "15" } });
    save();
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Undo" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(within(dialog()).getByTestId("credit-total").textContent).toBe("12 of 12 credits");
  });
});

describe("Credit total pop-up (S3-2, S3-3, S3-13)", () => {
  const openCredits = () => fireEvent.click(screen.getByRole("button", { name: /Credit total/ }));
  const dialog = () => screen.getByRole("dialog", { name: "Credit total" });
  const target = () => within(dialog()).getByLabelText("Credit target for Spring 2027");
  const save = () => fireEvent.click(within(dialog()).getByRole("button", { name: "Save" }));

  test("changing the target updates the running total; Save stores it", () => {
    finishSetup(["BFIN 322", "ECON 355", "BMIS 445", "OPER 340"]);
    updateData({ plan: { creditTarget: 15, pickedCourseCodes: ["BFIN 322", "ECON 355", "BMIS 445", "OPER 340"] } });
    render(<ResultsPage />);
    openCredits();
    expect(within(dialog()).getByTestId("credit-total").textContent).toBe("12 of 15 credits");
    fireEvent.change(target(), { target: { value: "12" } });
    expect(within(dialog()).getByTestId("credit-total").textContent).toBe("12 of 12 credits");
    save();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTestId("sidebar-credits").textContent).toBe("12 of 12 credits");
    expect(getData().plan.creditTarget).toBe(12);
  });

  test("a target that doesn't match shows the credit alert (S3-3)", () => {
    finishSetup();
    render(<ResultsPage />);
    openCredits();
    fireEvent.change(target(), { target: { value: "18" } });
    save();
    expect(screen.getByRole("alertdialog", { name: "You've picked 15 credits; your target is 18." })).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Keep these courses" }));
    expect(screen.getByTestId("sidebar-credits").textContent).toBe("15 of 18 credits");
  });

  test("Undo puts the target back", () => {
    finishSetup();
    render(<ResultsPage />);
    openCredits();
    fireEvent.change(target(), { target: { value: "18" } });
    save();
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Undo" }));
    expect(within(dialog()).getByTestId("credit-total").textContent).toBe("15 of 15 credits");
  });

  test("an empty target can't be saved", () => {
    finishSetup();
    render(<ResultsPage />);
    openCredits();
    fireEvent.change(target(), { target: { value: "" } });
    save();
    expect(within(dialog()).getByRole("alert").textContent).toBe("Enter a credit target for next term.");
    fireEvent.click(within(dialog()).getByRole("button", { name: "Cancel" }));
    expect(getData().plan.creditTarget).toBe(15);
  });
});

describe("Requirements left pop-up (S1-2, S3-13)", () => {
  const openReqs = () => fireEvent.click(screen.getByRole("button", { name: /Requirements left/ }));
  const dialog = () => screen.getByRole("dialog", { name: "Requirements left" });

  test("checking a requirement updates the count live; Save updates the sidebar", () => {
    finishSetup();
    withProfile();
    render(<ResultsPage />);
    const before = screen.getByTestId("sidebar-requirements").textContent!;
    const left = Number(before.split(" ")[0]);
    openReqs();
    expect(within(dialog()).getByTestId("left-count").textContent).toBe(`${left} requirements left over 3 terms`);
    fireEvent.click(within(dialog()).getByRole("checkbox", { name: /^ENGL 101/ }));
    expect(within(dialog()).getByTestId("left-count").textContent).toBe(`${left - 1} requirements left over 3 terms`);
    expect(screen.getByTestId("sidebar-requirements").textContent).toBe(before); // not saved yet
    fireEvent.click(within(dialog()).getByRole("button", { name: "Save" }));
    expect(screen.getByTestId("sidebar-requirements").textContent).toBe(`${left - 1} left over 3 terms`);
  });

  test("Cancel throws the checks away", () => {
    finishSetup();
    withProfile();
    render(<ResultsPage />);
    openReqs();
    fireEvent.click(within(dialog()).getByRole("checkbox", { name: /^ENGL 101/ }));
    fireEvent.click(within(dialog()).getByRole("button", { name: "Cancel" }));
    expect(getData().taken).toEqual([]);
  });
});

describe("Preferences pop-up (S2-1 to S2-3, S3-13)", () => {
  const openPrefs = () => fireEvent.click(screen.getByRole("button", { name: /Preferences/ }));
  const dialog = () => screen.getByRole("dialog", { name: "Preferences" });

  test("removing a limit and saving rebuilds the schedules", () => {
    finishSetup();
    render(<ResultsPage />);
    expect(screen.getByTestId("fit-count").textContent).toBe("4 schedules fit, best first");
    openPrefs();
    fireEvent.click(within(dialog()).getByRole("button", { name: "Remove No classes before 9:00 AM" }));
    expect(screen.getByTestId("fit-count").textContent).toBe("4 schedules fit, best first"); // not saved yet
    fireEvent.click(within(dialog()).getByRole("button", { name: "Save" }));
    expect(screen.getByTestId("fit-count").textContent).toBe("10 schedules fit, best first");
    expect(screen.getByTestId("sidebar-preferences").textContent).toBe("0 never · 1 prefer");
  });

  test("adding a preference says Added, and Cancel throws it away", () => {
    finishSetup(FIVE, []);
    render(<ResultsPage />);
    openPrefs();
    fireEvent.click(within(dialog()).getByRole("button", { name: /Prefer to finish by 5:30 PM/ }));
    expect(within(dialog()).getByText('Added under "Prefer".')).toBeDefined();
    fireEvent.click(within(dialog()).getByRole("button", { name: "Cancel" }));
    expect(getData().limits).toEqual([]);
    expect(screen.getByTestId("sidebar-preferences").textContent).toBe("0 never · 0 prefer");
  });

  test("an end time before the start time is refused (S2-3)", () => {
    finishSetup();
    render(<ResultsPage />);
    openPrefs();
    fireEvent.change(within(dialog()).getByLabelText("From"), { target: { value: "13:00" } });
    fireEvent.change(within(dialog()).getByLabelText("To"), { target: { value: "12:00" } });
    fireEvent.click(within(dialog()).getByRole("button", { name: /^Add/ }));
    expect(within(dialog()).getByText("End time must be after start time.")).toBeDefined();
  });
});

describe("star (S3-12)", () => {
  const star = () => screen.getByRole("button", { name: /favorites$/ });

  test("clicking the star adds the shown schedule to Favorites; clicking again removes it", () => {
    finishSetup();
    render(<ResultsPage />);
    expect(star().getAttribute("aria-label")).toBe("Add to favorites");
    expect(star().getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(star());
    expect(star().getAttribute("aria-label")).toBe("Remove from favorites");
    expect(getData().favorites).toHaveLength(1);
    fireEvent.click(star());
    expect(getData().favorites).toEqual([]);
  });

  test("each schedule has its own star", () => {
    finishSetup();
    render(<ResultsPage />);
    fireEvent.click(star());
    fireEvent.click(screen.getByRole("button", { name: "Next schedule" }));
    expect(star().getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: "Previous schedule" }));
    expect(star().getAttribute("aria-pressed")).toBe("true");
  });

  test("a swapped schedule is starred with its swap", () => {
    finishSetup(["BFIN 322", "BFIN 423"], []);
    render(<ResultsPage />);
    const panel = within(screen.getByRole("complementary", { name: "Sections" })).getByRole("region", { name: "BFIN 423" });
    const other = within(panel).getByRole("button", { pressed: false });
    const otherName = other.getAttribute("aria-label")!.split(",")[0];
    fireEvent.click(other);
    while (screen.queryByRole("alertdialog")) fireEvent.click(screen.getByRole("button", { name: "Acknowledge" }));
    fireEvent.click(star());
    const saved = getData().favorites[0].sections.map((s) => `${s.courseCode}-${s.sectionId}`);
    expect(saved).toContain(otherName);
  });
});

describe("Favorites list (S3-12)", () => {
  const favoritesButton = () => screen.getByRole("button", { name: /Favorites \(/ });
  const star = () => screen.getByRole("button", { name: /favorites$/ });
  const heading = () => screen.getByRole("heading", { level: 2 }).textContent;
  const blocks = () => screen.getAllByTestId("class-block").map((b) => b.getAttribute("aria-label")).join("|");

  test("with no favorites, the list says how to add one", () => {
    finishSetup();
    render(<ResultsPage />);
    expect(favoritesButton().textContent).toContain("Favorites (0)");
    fireEvent.click(favoritesButton());
    expect(screen.getByText("No favorites yet. Click ☆ on a schedule to add it.")).toBeDefined();
  });

  test("lists every starred schedule; clicking one shows it on the calendar", () => {
    finishSetup(FIVE, []);
    render(<ResultsPage />);
    fireEvent.click(star()); // schedule 1
    const first = blocks();
    fireEvent.click(screen.getByRole("button", { name: "Next schedule" }));
    fireEvent.click(screen.getByRole("button", { name: "Next schedule" }));
    fireEvent.click(star()); // schedule 3
    fireEvent.click(screen.getByRole("button", { name: "Next schedule" })); // now on schedule 4
    expect(favoritesButton().textContent).toContain("Favorites (2)");

    fireEvent.click(favoritesButton());
    const list = screen.getByRole("list", { name: "Favorites" });
    expect(within(list).getAllByRole("button")).toHaveLength(2);
    fireEvent.click(within(list).getByRole("button", { name: /^Favorite 1/ }));
    expect(screen.queryByRole("list", { name: "Favorites" })).toBeNull();
    expect(heading()).toBe("Favorite schedule");
    expect(blocks()).toBe(first);
    expect(screen.queryByRole("button", { name: "Next schedule" })).toBeNull();
    expect(star().getAttribute("aria-pressed")).toBe("true");
  });

  test("Back to ranked schedules returns to the arrows", () => {
    finishSetup(FIVE, []);
    render(<ResultsPage />);
    fireEvent.click(star());
    fireEvent.click(favoritesButton());
    fireEvent.click(within(screen.getByRole("list", { name: "Favorites" })).getAllByRole("button")[0]);
    fireEvent.click(screen.getByRole("button", { name: "← Back to ranked schedules" }));
    expect(heading()).toBe("Schedule 1 of 10");
  });

  test("favorites are still there after a reload", async () => {
    const db = memoryBackend(); // a pretend database instead of Supabase
    __setBackendForTests(db);
    await loadForUser("student-1");
    finishSetup();
    const { unmount } = render(<ResultsPage />);
    fireEvent.click(star());
    unmount();
    await whenSaved();
    __resetStoreForTests(); // forget what's in memory; load from the database again
    __setBackendForTests(db);
    await loadForUser("student-1");
    render(<ResultsPage />);
    expect(favoritesButton().textContent).toContain("Favorites (1)");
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

describe("swapping sections in the right panel (FR-11)", () => {
  const panelFor = (code: string) => within(screen.getByRole("complementary", { name: "Sections" })).getByRole("region", { name: code });
  const chosen = (code: string) => within(panelFor(code)).getByRole("button", { pressed: true });

  test("lists every section of each course, with the shown one selected", () => {
    finishSetup(FIVE, []);
    render(<ResultsPage />);
    expect(within(panelFor("BFIN 322")).getAllByRole("button")).toHaveLength(3);
    expect(within(panelFor("BMIS 445")).getAllByRole("button")).toHaveLength(1);
    expect(within(panelFor("BMIS 445")).getByText("Only one section")).toBeDefined();
    const label = chosen("BFIN 322").getAttribute("aria-label")!;
    expect(label.startsWith("BFIN 322-")).toBe(true);
  });

  test("clicking another section swaps it into the shown schedule", () => {
    finishSetup(FIVE, []);
    render(<ResultsPage />);
    const before = chosen("BFIN 322").getAttribute("aria-label");
    const other = within(panelFor("BFIN 322"))
      .getAllByRole("button", { pressed: false })[0];
    const otherName = other.getAttribute("aria-label")!.split(",")[0];
    fireEvent.click(other);
    expect(chosen("BFIN 322").getAttribute("aria-label")).not.toBe(before);
    expect(chosen("BFIN 322").getAttribute("aria-label")!.split(",")[0]).toBe(otherName);
    expect(screen.getAllByLabelText(new RegExp(`^${otherName}, `)).length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Schedule 1 of 10 (edited)");
  });

  test("each schedule keeps its own swaps while browsing", () => {
    finishSetup(FIVE, []);
    render(<ResultsPage />);
    fireEvent.click(within(panelFor("BFIN 322")).getAllByRole("button", { pressed: false })[0]);
    fireEvent.click(screen.getByRole("button", { name: "Next schedule" }));
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Schedule 2 of 10");
    fireEvent.click(screen.getByRole("button", { name: "Previous schedule" }));
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Schedule 1 of 10 (edited)");
  });

  test("BFIN 324's panel says Only section offered", () => {
    finishSetup(["BFIN 322", "BFIN 324"]);
    render(<ResultsPage />);
    expect(within(panelFor("BFIN 324")).getByText("* Only section offered")).toBeDefined();
  });
});

describe("swap alerts (S3-10, S3-11)", () => {
  const panelFor = (code: string) => within(screen.getByRole("complementary", { name: "Sections" })).getByRole("region", { name: code });
  const pick = (code: string, id: string) =>
    fireEvent.click(within(panelFor(code)).getByRole("button", { name: new RegExp(`^${code}-${id},`) }));
  const chosenId = (code: string) => within(panelFor(code)).getByRole("button", { pressed: true }).getAttribute("aria-label")!.split(",")[0];
  const dialog = () => screen.queryByRole("alertdialog");

  /** BFIN 322-02 (MWF 10:00) and BFIN 423-01 (TR 1:15) under both preset limits. */
  function setUp() {
    finishSetup(["BFIN 322", "BFIN 423"]);
    render(<ResultsPage />);
    pick("BFIN 322", "02"); // make sure the starting point is known
    pick("BFIN 423", "01");
    while (dialog()) fireEvent.click(screen.getByRole("button", { name: "Acknowledge" }));
    expect([chosenId("BFIN 322"), chosenId("BFIN 423")]).toEqual(["BFIN 322-02", "BFIN 423-01"]);
  }

  test("a clean swap shows no alert", () => {
    finishSetup(["BFIN 322", "BFIN 423"], []);
    render(<ResultsPage />);
    pick("BFIN 423", "02");
    expect(dialog()).toBeNull();
  });

  test("an overlapping swap alerts; Acknowledge keeps it", () => {
    setUp();
    pick("BFIN 322", "03"); // TR 1:15, same as BFIN 423-01
    expect(within(dialog()!).getByRole("heading").textContent).toBe("This overlaps with another section");
    expect(dialog()!.textContent).toContain("BFIN 322-03 overlaps BFIN 423-01 on Tue, Thu.");
    fireEvent.click(screen.getByRole("button", { name: "Acknowledge" }));
    expect(dialog()).toBeNull();
    expect(chosenId("BFIN 322")).toBe("BFIN 322-03");
    // Task 32: both classes stay on the calendar, side by side, outlined red.
    for (const label of ["BFIN 322-03, Tue 1:15 PM–2:30 PM", "BFIN 423-01, Tue 1:15 PM–2:30 PM"]) {
      expect(screen.getByLabelText(label).className).toContain("outline-bad");
      expect(screen.getByLabelText(label).style.width).toBe("calc(50% - 4px)");
    }
  });

  test("Undo restores the previous section", () => {
    setUp();
    pick("BFIN 322", "03");
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(dialog()).toBeNull();
    expect(chosenId("BFIN 322")).toBe("BFIN 322-02");
  });

  test("breaking a limit alerts 'This contradicts a preference/limit'", () => {
    setUp();
    pick("BFIN 322", "01"); // MWF 8:00 AM
    expect(within(dialog()!).getByRole("heading").textContent).toBe("This contradicts a preference/limit");
    expect(dialog()!.textContent).toContain("BFIN 322-01 breaks your limit “No classes before 9:00 AM”.");
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(chosenId("BFIN 322")).toBe("BFIN 322-02");
  });

  test("breaking a preference alerts too", () => {
    setUp();
    pick("BFIN 423", "02"); // MW until 7:00 PM
    expect(dialog()!.textContent).toContain("BFIN 423-02 breaks your preference “Prefer to finish by 5:30 PM”.");
  });

  test("overlap and contradiction show one after the other; Undo on the second still restores", () => {
    finishSetup(["BFIN 322", "ECON 355"]);
    render(<ResultsPage />);
    pick("BFIN 322", "02");
    pick("ECON 355", "01"); // MWF 8:00, breaks before-9
    fireEvent.click(screen.getByRole("button", { name: "Acknowledge" }));
    expect(chosenId("ECON 355")).toBe("ECON 355-01");
    pick("BFIN 322", "01"); // MWF 8:00: overlaps ECON 355-01 and breaks before-9
    expect(within(dialog()!).getByRole("heading").textContent).toBe("This overlaps with another section");
    fireEvent.click(screen.getByRole("button", { name: "Acknowledge" }));
    expect(within(dialog()!).getByRole("heading").textContent).toBe("This contradicts a preference/limit");
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(dialog()).toBeNull();
    expect(chosenId("BFIN 322")).toBe("BFIN 322-02");
  });

  test("Escape means Undo", () => {
    setUp();
    pick("BFIN 322", "03");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(dialog()).toBeNull();
    expect(chosenId("BFIN 322")).toBe("BFIN 322-02");
  });
});

describe("Only section offered (S3-6)", () => {
  test("BFIN 324's 7:30 AM section is kept and marked, instead of no fit", () => {
    finishSetup(["BFIN 322", "BFIN 324"]); // BFIN 324's only section is TR 7:30 AM
    render(<ResultsPage />);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByTestId("fit-count").textContent).toBe("2 schedules fit, best first");
    expect(screen.getByRole("list", { name: "Only section offered" }).textContent).toBe(
      "* Only section offered: BFIN 324-01 breaks “No classes before 9:00 AM”",
    );
    expect(screen.getAllByText("* Only section offered")).toHaveLength(3); // Tue and Thu blocks, plus the panel
  });
});

describe("no schedule fits (S3-8)", () => {
  // Before 9 and all of Tue/Thu blocked: BFIN 322 can only be 02 and BFIN 422 only 01, both MWF 10:00.
  const clash = () => finishSetup(["BFIN 322", "BFIN 422"], [PRESETS[0], makeLimit("hard", "TR", "12:00 AM", "11:59 PM")]);

  test("names what conflicts", () => {
    clash();
    render(<ResultsPage />);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("No schedule fits your hard limits");
    expect(alert.textContent).toContain("Every BFIN 322 section you can take overlaps every BFIN 422 section you can take.");
    expect(screen.queryByRole("group", { name: "Weekly calendar" })).toBeNull();
    expect(screen.queryByTestId("fit-count")).toBeNull();
  });

  test("Change courses opens setup at step 4", () => {
    clash();
    render(<ResultsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Change courses" }));
    expect(getData().wizardStep).toBe(4);
    expect(router.push).toHaveBeenCalledWith("/setup");
  });

  test("Change time limits opens setup at step 5", () => {
    clash();
    render(<ResultsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Change time limits" }));
    expect(getData().wizardStep).toBe(5);
    expect(router.push).toHaveBeenCalledWith("/setup");
  });
});
