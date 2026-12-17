import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { memoryBackend } from "@/state/memoryBackend";
import { __resetStoreForTests, __setBackendForTests, getData, loadForUser, updateData, whenSaved } from "@/state/store";
import SetupPage from "./page";

// A stand-in for the Next.js router, so tests can see where the page navigates.
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => {
  localStorage.clear();
  __resetStoreForTests();
  router.push.mockClear();
});
afterEach(cleanup);

const heading = () => screen.getByRole("heading", { level: 1 }).textContent;
const click = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const alerts = () => screen.queryAllByRole("alert").map((a) => a.textContent);
const choose = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

/** A student who has finished every step's required fields, so Next always works. */
function fillValidProfile() {
  updateData({
    profile: {
      year: "Junior",
      graduationTerm: "Spring 2028",
      major: "MAJ_BUAD",
      concentrations: ["CON_FINC", "CON_BUAN"],
      minors: [],
    },
    // 5 offered courses = 15 credits, matching the default target, so step 4 passes too
    plan: { studyingInFlorence: false, creditTarget: 15, pickedCourseCodes: ["BFIN 322", "ECON 355", "BMIS 445", "OPER 340", "BMIS 301"] },
  });
}

describe("setup wizard shell", () => {
  beforeEach(fillValidProfile);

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

  test("the current step is saved, so a refresh keeps your place", async () => {
    const db = memoryBackend(); // a pretend database instead of Supabase
    __setBackendForTests(db);
    await loadForUser("student-1"); // loads the student's (empty) saved data
    fillValidProfile();
    render(<SetupPage />);
    click(/^Next →$/);
    click(/^Next →$/);
    expect(getData().wizardStep).toBe(3);
    cleanup();
    await whenSaved();
    __resetStoreForTests(); // like reloading the page
    __setBackendForTests(db);
    await loadForUser("student-1");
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

describe("step 1: year and graduation term", () => {
  test("Next with nothing chosen stays on the page and asks for the year (S1-5)", () => {
    render(<SetupPage />);
    click(/^Next →$/);
    expect(screen.getByText("Step 1 of 5")).toBeDefined();
    expect(alerts()).toEqual(["Choose your year to continue."]);
  });

  test("the message moves on to the graduation term once a year is chosen (S1-5)", () => {
    render(<SetupPage />);
    click(/^Next →$/);
    choose("Year", "Junior");
    expect(alerts()).toEqual(["Choose your graduation term to continue."]);
  });

  test("picking the current term shows the message right away and blocks Next (S1-6)", () => {
    render(<SetupPage />);
    choose("Year", "Junior");
    choose("Expected graduation", "Fall 2026");
    expect(alerts()).toEqual(["Pick a graduation term after Fall 2026."]);
    click(/^Next →$/);
    expect(screen.getByText("Step 1 of 5")).toBeDefined();
  });

  test("graduation menu shows May/Dec labels", () => {
    render(<SetupPage />);
    const options = [...(screen.getByLabelText("Expected graduation") as HTMLSelectElement).options].map((o) => o.text);
    expect(options).toContain("May 2028");
    expect(options).toContain("Dec 2026");
  });

  test("a valid choice shows terms left, saves, and Next goes to step 2", () => {
    render(<SetupPage />);
    choose("Year", "Junior");
    choose("Expected graduation", "Spring 2028");
    expect(alerts()).toEqual([]);
    expect(screen.getByText("3 terms left: Spring 2027 through Spring 2028")).toBeDefined();
    expect(getData().profile).toMatchObject({ year: "Junior", graduationTerm: "Spring 2028" });
    click(/^Next →$/);
    expect(screen.getByText("Step 2 of 5")).toBeDefined();
  });
});

describe("step 2: program", () => {
  beforeEach(() => {
    updateData({ wizardStep: 2, profile: { ...getData().profile, year: "Junior", graduationTerm: "Spring 2028" } });
  });

  test("Next without a major stays on the page and asks for it (S1-5)", () => {
    render(<SetupPage />);
    click(/^Next →$/);
    expect(screen.getByText("Step 2 of 5")).toBeDefined();
    expect(alerts()).toEqual(["Choose your major to continue."]);
  });

  test("the majors come from programs.csv", () => {
    render(<SetupPage />);
    const options = [...(screen.getByLabelText("Major") as HTMLSelectElement).options].map((o) => o.text);
    expect(options).toEqual(["Choose…", "Accounting", "Business Administration"]);
  });

  test("Business Administration shows its concentrations and saves them (S1-1)", () => {
    render(<SetupPage />);
    choose("Major", "MAJ_BUAD");
    click(/^Next →$/);
    expect(alerts()).toEqual(["Choose at least one concentration to continue."]);
    fireEvent.click(screen.getByLabelText("Finance"));
    fireEvent.click(screen.getByLabelText(/Business Analytics/));
    expect(getData().profile.concentrations).toEqual(["CON_FINC", "CON_BUAN"]);
    click(/^Next →$/);
    expect(screen.getByText("Step 3 of 5")).toBeDefined();
  });

  test("International Business can only be added as a second concentration (R8)", () => {
    render(<SetupPage />);
    choose("Major", "MAJ_BUAD");
    const intb = () => screen.getByRole("checkbox", { name: /International Business/ }) as HTMLInputElement;
    expect(intb().disabled).toBe(true);
    expect(intb().closest("label")!.textContent).toContain("can only be added as a second concentration");
    fireEvent.click(screen.getByLabelText("Finance"));
    expect(intb().disabled).toBe(false);
    fireEvent.click(intb());
    expect(getData().profile.concentrations).toEqual(["CON_FINC", "CON_INTB"]);
    // Removing Finance leaves International Business alone, so it goes too.
    fireEvent.click(screen.getByLabelText("Finance"));
    expect(getData().profile.concentrations).toEqual([]);
  });

  test("no \"Verify with your advisor\" badges, just one note about the catalog", () => {
    render(<SetupPage />);
    choose("Major", "MAJ_BUAD");
    // No per-program badge (Business Analytics is VERIFY in programs.csv); one catalog note instead.
    expect(screen.getByRole("checkbox", { name: /Business Analytics/ }).closest("label")!.textContent).toBe("Business Analytics");
    expect(screen.queryByText(/Verify with your advisor/)).toBeNull();
    expect(screen.getByTestId("catalog-note").textContent).toBe(
      "Requirements are from Gonzaga's 2026–27 catalog. Confirm your plan with your advisor.",
    );
    expect(screen.getByLabelText("Finance").closest("label")!.textContent).not.toContain("Verify");
  });

  test("minors for non-business students only are hidden", () => {
    render(<SetupPage />);
    choose("Major", "MAJ_BUAD");
    const minors = screen.getByRole("group", { name: "Minors (optional)" });
    expect(minors.textContent).toContain("Economics");
    expect(minors.textContent).not.toContain("Human Resource Management");
  });

  test("Accounting shows only International Business as an optional concentration", () => {
    render(<SetupPage />);
    choose("Major", "MAJ_ACCT");
    expect(screen.queryByLabelText("Finance")).toBeNull();
    expect((screen.getByRole("checkbox", { name: /International Business/ }) as HTMLInputElement).disabled).toBe(false);
    click(/^Next →$/);
    expect(screen.getByText("Step 3 of 5")).toBeDefined();
  });

  test("changing the major clears concentrations", () => {
    render(<SetupPage />);
    choose("Major", "MAJ_BUAD");
    fireEvent.click(screen.getByLabelText("Finance"));
    choose("Major", "MAJ_ACCT");
    expect(getData().profile.concentrations).toEqual([]);
  });
});

describe("step 3: required courses", () => {
  beforeEach(() => {
    fillValidProfile();
    updateData({ wizardStep: 3 });
  });
  const count = () => screen.getByTestId("left-count").textContent;
  const status = (programId: string, groupId: string) =>
    within(screen.getByTestId(`group-${programId}-${groupId}`)).getByTestId("group-status").textContent;

  test("groups by program, then by requirement group, with the rule in plain words (S1-1)", () => {
    render(<SetupPage />);
    for (const name of ["Business core (BBA)", "Business Administration major", "Finance concentration", "Business Analytics concentration"]) {
      expect(screen.getByRole("region", { name })).toBeDefined();
    }
    expect(screen.getByRole("group", { name: /Math · Choose 1 of/ })).toBeDefined();
    expect(screen.getByRole("group", { name: /Finance elective · 3 credits from/ })).toBeDefined();
    expect(screen.getAllByLabelText("BFIN 322 · Intermediate Finance")).toHaveLength(1);
    expect(count()).toBe("14 courses left over 3 terms");
  });

  test("checking a course updates the count and the group, and unchecking puts it back (S1-2)", () => {
    render(<SetupPage />);
    expect(status("CON_FINC", "req")).toBe("Not started");
    fireEvent.click(screen.getByLabelText("BFIN 322 · Intermediate Finance"));
    expect(count()).toBe("13 courses left over 3 terms");
    expect(status("CON_FINC", "req")).toBe("Partly complete");
    expect(getData().taken).toEqual(["BFIN 322"]);
    fireEvent.click(screen.getByLabelText("BFIN 322 · Intermediate Finance"));
    expect(count()).toBe("14 courses left over 3 terms");
  });

  test("a choose-one group is complete with any one course (S1-3)", () => {
    render(<SetupPage />);
    fireEvent.click(screen.getByLabelText("MATH 157 · Calculus I"));
    expect(status("BBA_CORE", "math")).toBe("Complete");
    fireEvent.click(screen.getByLabelText("MATH 114 · Business Calculus"));
    expect(count()).toBe("13 courses left over 3 terms");
  });

  test("an old course number is in the checklist and counts as the new one", () => {
    render(<SetupPage />);
    const old = screen.getByRole("checkbox", { name: /BMIS 331/ });
    expect(old.closest("label")!.textContent).toContain("counts as BMIS 301");
    fireEvent.click(old);
    expect(screen.getByLabelText(/^BMIS 301/).closest("label")!.textContent).toContain("met by BMIS 331");
    expect(count()).toBe("13 courses left over 3 terms");
  });

  test("TEXT groups are shown, not checked; Broadening isn't needed with two concentrations", () => {
    render(<SetupPage />);
    expect(status("MAJ_BUAD", "broad")).toBe("Not needed");
    expect(screen.getByText("3-credit upper-division business course outside your concentration(s)")).toBeDefined();
  });

  test("rules from rules.csv are shown with their program", () => {
    render(<SetupPage />);
    expect(screen.getByRole("region", { name: "Business core (BBA)" }).textContent).toContain(
      "At least 50% of all business courses must be taken at Gonzaga.",
    );
  });

  test("a course taken under another number can be added from the search", () => {
    render(<SetupPage />);
    fireEvent.change(screen.getByLabelText("Add a course you've taken"), { target: { value: "bmis331" } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(getData().taken).toEqual(["BMIS 331"]);
  });

  test("more than 6 courses a term shows the warning until enough are checked (S1-7)", () => {
    const warning = "That's more than 6 courses a term. Check your graduation date with your advisor.";
    updateData({ profile: { ...getData().profile, graduationTerm: "Fall 2027" } }); // 2 terms left
    render(<SetupPage />);
    expect(screen.getByRole("status").textContent).toBe(warning);
    for (const name of ["BFIN 322 · Intermediate Finance", "BFIN 367 · Financial Reporting and Analysis"]) {
      fireEvent.click(screen.getByLabelText(name));
    }
    expect(count()).toBe("12 courses left over 2 terms"); // exactly 6 a term
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("step 4: next term's courses", () => {
  beforeEach(() => {
    fillValidProfile();
    updateData({ wizardStep: 4, plan: { studyingInFlorence: false, creditTarget: 15, pickedCourseCodes: [] } });
  });
  const total = () => screen.getByTestId("credit-total").textContent;
  const nextTermList = () => screen.queryByRole("list", { name: "Next term" })?.textContent ?? "";

  test("picked courses are listed under Next term, with a running total (S3-1, S3-2)", () => {
    render(<SetupPage />);
    expect(total()).toBe("0 of 15 credits");
    for (const name of ["BFIN 322 · Intermediate Finance", "ECON 355 · Regression Analysis", "BMIS 445 · Analytics Practicum 1", "OPER 340 · Operations Management"]) {
      fireEvent.click(screen.getByLabelText(name));
    }
    expect(total()).toBe("12 of 15 credits");
    expect(nextTermList()).toContain("BFIN 322");
    expect(nextTermList()).toContain("OPER 340");
    expect(getData().plan.pickedCourseCodes).toEqual(["BFIN 322", "ECON 355", "BMIS 445", "OPER 340"]);
  });

  test("the still-needed courses are grouped by requirement", () => {
    render(<SetupPage />);
    expect(screen.getByRole("region", { name: "Finance concentration · Finance elective" }).textContent).toContain("3 credits from · 1 left");
  });

  test("changing the credit target updates the total", () => {
    render(<SetupPage />);
    fireEvent.click(screen.getByLabelText("BFIN 322 · Intermediate Finance"));
    fireEvent.change(screen.getByLabelText("Credit target for Spring 2027"), { target: { value: "12" } });
    expect(total()).toBe("3 of 12 credits");
    expect(getData().plan.creditTarget).toBe(12);
  });

  test("× removes a course from Next term", () => {
    render(<SetupPage />);
    fireEvent.click(screen.getByLabelText("BFIN 322 · Intermediate Finance"));
    fireEvent.click(screen.getByRole("button", { name: "Remove BFIN 322 from next term" }));
    expect(total()).toBe("0 of 15 credits");
    expect(nextTermList()).toBe("");
  });

  test("taken courses aren't offered", () => {
    updateData({ taken: ["BFIN 322"] });
    render(<SetupPage />);
    expect(screen.queryByLabelText("BFIN 322 · Intermediate Finance")).toBeNull();
  });

  test("courses not offered next term say so, and can still be picked", () => {
    render(<SetupPage />);
    const bfin426 = screen.getByRole("checkbox", { name: /^BFIN 426/ });
    expect(bfin426.closest("label")!.textContent).toContain("Not offered Spring 2027");
    const bfin322 = screen.getByLabelText("BFIN 322 · Intermediate Finance");
    expect(bfin322.closest("label")!.textContent).not.toContain("Not offered");
    fireEvent.click(bfin426);
    expect(getData().plan.pickedCourseCodes).toContain("BFIN 426");
  });

  test("the Florence option is saved and switches to Florence sections", () => {
    render(<SetupPage />);
    fireEvent.click(screen.getByLabelText(/studying in Florence/));
    expect(getData().plan.studyingInFlorence).toBe(true);
    // The sample catalog has no Florence sections, so BFIN 322 isn't offered there.
    expect(screen.getByLabelText(/^BFIN 322/).closest("label")!.textContent).toContain("Not offered Spring 2027");
  });

  test("any catalog course can be added, is picked for next term, and × removes it", () => {
    render(<SetupPage />);
    fireEvent.change(screen.getByLabelText("Course code or title"), { target: { value: "mgmt 355" } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(getData().manualCourses).toEqual(["MGMT 355"]);
    expect(getData().plan.pickedCourseCodes).toEqual(["MGMT 355"]);
    expect(screen.getByRole("region", { name: "Added by you" })).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Remove MGMT 355" }));
    expect(getData().manualCourses).toEqual([]);
    expect(getData().plan.pickedCourseCodes).toEqual([]);
  });

  test("searching by title shows matches to click", () => {
    render(<SetupPage />);
    fireEvent.change(screen.getByLabelText("Course code or title"), { target: { value: "international" } });
    fireEvent.click(within(screen.getByRole("list", { name: "Matching courses" })).getByRole("button", { name: /MGMT 355/ }));
    expect(getData().manualCourses).toEqual(["MGMT 355"]);
  });

  test("unknown or repeated codes show a message and aren't added", () => {
    render(<SetupPage />);
    const add = (code: string) => {
      fireEvent.change(screen.getByLabelText("Course code or title"), { target: { value: code } });
      fireEvent.click(screen.getByRole("button", { name: "Add" }));
    };
    add("CPSC 121");
    expect(alerts()).toContain("CPSC 121 isn't in the Gonzaga course catalog.");
    add("MGMT 355");
    add("mgmt355");
    expect(alerts()).toContain("MGMT 355 is already on your list.");
    expect(getData().manualCourses).toEqual(["MGMT 355"]);
  });
});

describe("step 4 checks on Next", () => {
  const pick = (codes: string[], creditTarget = 15) => {
    fillValidProfile();
    updateData({ wizardStep: 4, plan: { studyingInFlorence: false, creditTarget, pickedCourseCodes: codes } });
  };
  const five = ["BFIN 322", "ECON 355", "BMIS 445", "OPER 340", "BMIS 301"];

  test("no courses picked: Pick at least one course for next term. (S3-4)", () => {
    pick([]);
    render(<SetupPage />);
    click(/^Next →$/);
    expect(alerts()).toEqual(["Pick at least one course for next term."]);
    expect(screen.getByText("Step 4 of 5")).toBeDefined();
  });

  const alertTitle = () => screen.queryByRole("alertdialog")?.querySelector("h2")?.textContent ?? null;

  test("credits off target: an alert on top right away, not under the form (S3-3)", () => {
    pick(["BFIN 322", "ECON 355", "BMIS 445", "OPER 340"]);
    render(<SetupPage />);
    click(/^Next →$/);
    expect(alertTitle()).toBe("You've picked 12 credits; your target is 15.");
    expect(alerts()).toEqual([]);
    expect(screen.getByText("Step 4 of 5")).toBeDefined();
  });

  test("credits off target: Keep these courses goes on (S3-3)", () => {
    pick(["BFIN 322", "ECON 355", "BMIS 445", "OPER 340"]);
    render(<SetupPage />);
    click(/^Next →$/);
    click(/Keep these courses/);
    expect(screen.getByText("Step 5 of 5")).toBeDefined();
  });

  test("Undo puts the courses back to how they were when the step opened", () => {
    fillValidProfile();
    updateData({ wizardStep: 3, plan: { studyingInFlorence: false, creditTarget: 15, pickedCourseCodes: ["BFIN 322", "ECON 355", "BMIS 445", "OPER 340", "BMIS 301"] } });
    render(<SetupPage />);
    click(/^Next →$/); // arrive on step 4 with 5 courses
    fireEvent.click(screen.getByRole("button", { name: "Remove BMIS 445 from next term" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove OPER 340 from next term" }));
    click(/^Next →$/);
    expect(alertTitle()).toBe("You've picked 9 credits; your target is 15.");
    click(/^Undo$/);
    expect(alertTitle()).toBeNull();
    expect(getData().plan.pickedCourseCodes).toEqual(["BFIN 322", "ECON 355", "BMIS 445", "OPER 340", "BMIS 301"]);
    expect(screen.getByText("Step 4 of 5")).toBeDefined();
  });

  test("Escape closes the alert and keeps the courses as they are", () => {
    pick(["BFIN 322", "ECON 355", "BMIS 445", "OPER 340"]);
    render(<SetupPage />);
    click(/^Next →$/);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(alertTitle()).toBeNull();
    expect(getData().plan.pickedCourseCodes).toHaveLength(4);
  });

  test("credits on target go straight on", () => {
    pick(five);
    render(<SetupPage />);
    click(/^Next →$/);
    expect(screen.getByText("Step 5 of 5")).toBeDefined();
  });

  test("a course with no sections: alert on top with Remove it (S3-5)", () => {
    pick(["BFIN 322", "ECON 355", "BMIS 445", "OPER 340", "BFIN 426"]);
    render(<SetupPage />);
    click(/^Next →$/);
    expect(alertTitle()).toBe("BFIN 426 isn't offered next term.");
    expect(screen.getByText("Step 4 of 5")).toBeDefined();
    click(/Remove it/);
    expect(getData().plan.pickedCourseCodes).not.toContain("BFIN 426");
    // Now 12 of 15 credits, so the credit alert shows next
    expect(alertTitle()).toBe("You've picked 12 credits; your target is 15.");
    click(/Keep these courses/);
    expect(screen.getByText("Step 5 of 5")).toBeDefined();
  });

  test("Build my schedule with nothing picked shows the same message (S3-4)", () => {
    fillValidProfile();
    updateData({ wizardStep: 5, plan: { studyingInFlorence: false, creditTarget: 15, pickedCourseCodes: [] } });
    render(<SetupPage />);
    click(/Build my schedule/);
    expect(alerts()).toEqual(["Pick at least one course for next term."]);
  });
});

describe("step 5: time limits", () => {
  beforeEach(() => {
    fillValidProfile();
    updateData({ wizardStep: 5 });
  });
  const box = (name: string) => screen.getByRole("region", { name }).textContent;
  const addLimitWith = (type: string, days: string, from: string, to: string) => {
    choose("Type", type);
    choose("Days", days);
    choose("From", from);
    choose("To", to);
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
  };

  test("a hard limit is saved and shown under Never (S2-1)", () => {
    render(<SetupPage />);
    addLimitWith("hard", "MTWRF", "00:00", "09:00");
    expect(box("Never")).toContain("No classes before 9:00 AM");
    expect(screen.getByRole("status").textContent).toBe('Saved under "Never".');
    expect(getData().limits.map((l) => l.label)).toEqual(["No classes before 9:00 AM"]);
  });

  test("a soft preference is saved and shown under Prefer (S2-2)", () => {
    render(<SetupPage />);
    addLimitWith("soft", "MTWRF", "17:30", "23:59");
    expect(box("Prefer")).toContain("Prefer to finish by 5:30 PM");
    expect(box("Never")).toContain("None yet");
  });

  test("end at or before start isn't saved (S2-3)", () => {
    render(<SetupPage />);
    addLimitWith("hard", "F", "13:00", "12:00");
    expect(alerts()).toContain("End time must be after start time.");
    expect(getData().limits).toEqual([]);
  });

  test("quick-add presets, which hide once saved; × removes", () => {
    render(<SetupPage />);
    fireEvent.click(screen.getByRole("button", { name: "+ No classes before 9:00 AM" }));
    fireEvent.click(screen.getByRole("button", { name: "+ Prefer to finish by 5:30 PM" }));
    expect(screen.queryByText("Quick add:")).toBeNull();
    expect(getData().limits).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Remove No classes before 9:00 AM" }));
    expect(box("Never")).toContain("None yet");
    expect(screen.getByRole("button", { name: "+ No classes before 9:00 AM" })).toBeDefined();
  });

  test("the same limit can't be saved twice", () => {
    render(<SetupPage />);
    addLimitWith("hard", "MTWRF", "12:00", "13:00");
    addLimitWith("hard", "MTWRF", "12:00", "13:00");
    expect(alerts()).toContain("That limit is already saved.");
    expect(getData().limits).toHaveLength(1);
  });
});

describe("finishing setup", () => {
  test("Build my schedule saves setup as done and opens the results screen", () => {
    fillValidProfile();
    updateData({ wizardStep: 5 });
    render(<SetupPage />);
    expect(getData().setupDone).toBe(false);
    click(/Build my schedule/);
    expect(getData().setupDone).toBe(true);
    expect(router.push).toHaveBeenCalledWith("/results");
  });

  test("it doesn't leave step 5 while a check fails", () => {
    fillValidProfile();
    updateData({ wizardStep: 5, plan: { studyingInFlorence: false, creditTarget: 15, pickedCourseCodes: [] } });
    render(<SetupPage />);
    click(/Build my schedule/);
    expect(router.push).not.toHaveBeenCalled();
    expect(getData().setupDone).toBe(false);
  });
});
