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
const alerts = () => screen.queryAllByRole("alert").map((a) => a.textContent);
const choose = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

/** A student who has finished every step's required fields, so Next always works. */
function fillValidProfile() {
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

  test("Business Administration shows its concentrations and saves them (S1-1)", () => {
    render(<SetupPage />);
    choose("Major", "Business Administration");
    fireEvent.click(screen.getByLabelText("Finance"));
    fireEvent.click(screen.getByLabelText("Business Analytics"));
    expect(getData().profile.concentrations).toEqual(["Finance", "Business Analytics"]);
    expect(screen.queryByRole("status")).toBeNull();
    click(/^Next →$/);
    expect(screen.getByText("Step 3 of 5")).toBeDefined();
  });

  test("an unsupported major shows it isn't available yet but still lets you continue (S1-8)", () => {
    render(<SetupPage />);
    choose("Major", "Accounting");
    expect(screen.getByRole("status").textContent).toContain("Accounting isn't available yet.");
    expect(screen.queryByLabelText("Finance")).toBeNull(); // concentrations are only for Business Administration
    click(/^Next →$/);
    expect(screen.getByText("Step 3 of 5")).toBeDefined();
  });

  test("Marketing and minors aren't available yet either (S1-8)", () => {
    render(<SetupPage />);
    choose("Major", "Business Administration");
    fireEvent.click(screen.getByLabelText("Marketing"));
    fireEvent.click(screen.getByLabelText("Spanish"));
    const note = screen.getByRole("status").textContent;
    expect(note).toContain("Marketing concentration isn't available yet.");
    expect(note).toContain("Spanish minor isn't available yet.");
  });

  test("changing the major clears concentrations", () => {
    render(<SetupPage />);
    choose("Major", "Business Administration");
    fireEvent.click(screen.getByLabelText("Finance"));
    choose("Major", "Economics");
    expect(getData().profile.concentrations).toEqual([]);
  });
});

describe("step 3: checklist", () => {
  beforeEach(() => {
    fillValidProfile();
    updateData({ wizardStep: 3 });
  });
  const count = () => screen.getByTestId("left-count").textContent;

  test("shows every requirement for the program, university core included, grouped (S1-1)", () => {
    render(<SetupPage />);
    for (const h of ["University core", "Business core", "Finance concentration", "Business Analytics concentration"]) {
      expect(screen.getByRole("heading", { level: 2, name: h })).toBeDefined();
    }
    expect(screen.getByLabelText("PHIL 101 Reasoning")).toBeDefined();
    expect(screen.getByLabelText("BFIN 322 · Intermediate Finance")).toBeDefined();
    expect(count()).toBe("40 requirements left over 3 terms");
  });

  test("checking a requirement updates the count, and unchecking puts it back (S1-2)", () => {
    render(<SetupPage />);
    fireEvent.click(screen.getByLabelText("ENGL 101"));
    expect(count()).toBe("39 requirements left over 3 terms");
    expect(getData().taken).toEqual(["engl-101"]);
    fireEvent.click(screen.getByLabelText("ENGL 101"));
    expect(count()).toBe("40 requirements left over 3 terms");
  });

  test("a choose-one group counts once, whichever course is checked (S1-3)", () => {
    render(<SetupPage />);
    const group = screen.getByRole("group", { name: /Choose one: MATH 114, MATH 148, or MATH 157/ });
    expect(group.textContent).not.toContain("Done");
    fireEvent.click(screen.getByLabelText("MATH 148"));
    expect(count()).toBe("39 requirements left over 3 terms");
    expect(group.textContent).toContain("Done");
    fireEvent.click(screen.getByLabelText("MATH 114"));
    expect(count()).toBe("39 requirements left over 3 terms");
  });

  test("a core category is one checkbox (S1-4)", () => {
    render(<SetupPage />);
    fireEvent.click(screen.getByLabelText(/Core History/));
    expect(count()).toBe("39 requirements left over 3 terms");
  });

  test("more than 6 courses a term shows the warning until enough are checked (S1-7)", () => {
    const warning = "That's more than 6 courses a term. Check your graduation date with your advisor.";
    render(<SetupPage />);
    expect(screen.getByRole("status").textContent).toBe(warning);
    // Check the first 22 single-box requirements: 40 - 22 = 18 left = exactly 6 a term.
    const boxes = screen.getAllByRole("checkbox").filter((b) => !b.closest("fieldset"));
    boxes.slice(0, 22).forEach((b) => fireEvent.click(b));
    expect(count()).toBe("18 requirements left over 3 terms");
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("step 3: adding courses by hand (S1-8)", () => {
  const addCode = (code: string) => {
    fireEvent.change(screen.getByLabelText("Course code"), { target: { value: code } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
  };

  test("an unsupported major gets the add-by-hand box instead of a checklist", () => {
    updateData({ wizardStep: 3, profile: { ...getData().profile, year: "Junior", graduationTerm: "Spring 2028", major: "Accounting" } });
    render(<SetupPage />);
    const box = screen.getByRole("region", { name: "Add your courses by hand" });
    expect(box.textContent).toContain("Accounting isn't available yet.");
    expect(screen.queryByTestId("left-count")).toBeNull();
  });

  test("added courses are listed, saved, and picked for next term; × removes them", () => {
    updateData({ wizardStep: 3, profile: { ...getData().profile, major: "Economics" } });
    render(<SetupPage />);
    addCode("bfin322");
    addCode("ECON 355");
    expect(getData().manualCourses).toEqual(["BFIN 322", "ECON 355"]);
    expect(getData().plan.pickedCourseCodes).toEqual(["BFIN 322", "ECON 355"]);
    expect(screen.getByText("BFIN 322")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Remove BFIN 322" }));
    expect(getData().manualCourses).toEqual(["ECON 355"]);
    expect(getData().plan.pickedCourseCodes).toEqual(["ECON 355"]);
  });

  test("unknown or repeated codes show a message and aren't added", () => {
    updateData({ wizardStep: 3, profile: { ...getData().profile, major: "Economics" } });
    render(<SetupPage />);
    addCode("CPSC 121");
    expect(alerts()).toContain("CPSC 121 isn't in the sample course list.");
    addCode("BMIS 445");
    addCode("bmis445");
    expect(alerts()).toContain("BMIS 445 is already on your list.");
    expect(getData().manualCourses).toEqual(["BMIS 445"]);
  });

  test("the sample program with a Spanish minor shows the checklist and the box", () => {
    fillValidProfile();
    updateData({ wizardStep: 3, profile: { ...getData().profile, minors: ["Spanish"] } });
    render(<SetupPage />);
    expect(screen.getByTestId("left-count")).toBeDefined();
    expect(screen.getByRole("region", { name: "Add your courses by hand" }).textContent).toContain(
      "Spanish minor isn't available yet.",
    );
  });

  test("the sample program alone doesn't show the box", () => {
    fillValidProfile();
    updateData({ wizardStep: 3 });
    render(<SetupPage />);
    expect(screen.queryByRole("region", { name: "Add your courses by hand" })).toBeNull();
  });
});

describe("step 4: next term's courses", () => {
  beforeEach(() => {
    fillValidProfile();
    updateData({ wizardStep: 4 });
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

  test("taken requirements aren't offered, and core categories can't be picked", () => {
    updateData({ taken: ["bfin-322"] });
    render(<SetupPage />);
    expect(screen.queryByLabelText("BFIN 322 · Intermediate Finance")).toBeNull();
    expect((screen.getByLabelText("Core History") as HTMLInputElement).disabled).toBe(true);
  });

  test("courses added by hand show up to pick", () => {
    updateData({ profile: { ...getData().profile, major: "Economics" }, manualCourses: ["ECON 355"] });
    render(<SetupPage />);
    expect(screen.getByLabelText("ECON 355 · Regression Analysis")).toBeDefined();
  });
});
