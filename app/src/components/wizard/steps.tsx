"use client";
// The five setup steps, in the order specs/v1-spec.md gives them.
// Tasks 9–17 fill in each step's body and its check.
import type { ComponentType } from "react";
import { checkProgramStep, checkYearStep, graduationTermProblem, unsupportedPrograms } from "@/lib/setupChecks";
import type { AppData } from "@/state/appData";
import { updateData, useAppData } from "@/state/store";
import ChecklistStep from "./ChecklistStep";
import LimitsStep from "./LimitsStep";
import ManualCourses from "./ManualCourses";
import NextTermStep from "./NextTermStep";
import { checkNextTermStep } from "./nextTermChecks";
import ProgramStep from "./ProgramStep";
import YearStep from "./YearStep";

/** Step 5 wired to the saved data. */
function LimitsStepBody() {
  const { limits } = useAppData();
  return <LimitsStep limits={limits} onChange={(l) => updateData({ limits: l })} />;
}

/** Step 4 wired to the saved data. */
function NextTermStepBody() {
  const { profile, taken, manualCourses, plan } = useAppData();
  return (
    <NextTermStep
      profile={profile}
      taken={taken}
      manualCourses={manualCourses}
      plan={plan}
      onChange={(p) => updateData({ plan: p })}
    />
  );
}

/** Step 3 wired to the saved data. */
function ChecklistStepBody() {
  const { profile, taken, manualCourses } = useAppData();
  const unsupported = unsupportedPrograms(profile);

  // A course added by hand is also picked for next term; removing it unpicks it.
  const addManual = (code: string) =>
    updateData((d) => ({
      manualCourses: [...d.manualCourses, code],
      plan: { ...d.plan, pickedCourseCodes: [...d.plan.pickedCourseCodes.filter((c) => c !== code), code] },
    }));
  const removeManual = (code: string) =>
    updateData((d) => ({
      manualCourses: d.manualCourses.filter((c) => c !== code),
      plan: { ...d.plan, pickedCourseCodes: d.plan.pickedCourseCodes.filter((c) => c !== code) },
    }));

  return (
    <ChecklistStep profile={profile} taken={taken} onChange={(t) => updateData({ taken: t })}>
      {unsupported.length > 0 && (
        <ManualCourses programs={unsupported} courses={manualCourses} onAdd={addManual} onRemove={removeManual} />
      )}
    </ChecklistStep>
  );
}

/** Step 2 wired to the saved data. */
function ProgramStepBody() {
  const { profile } = useAppData();
  return <ProgramStep profile={profile} onChange={(p) => updateData({ profile: p })} />;
}

/** Step 1 wired to the saved data. */
function YearStepBody() {
  const { profile } = useAppData();
  return <YearStep profile={profile} onChange={(p) => updateData({ profile: p })} />;
}

export interface WizardStep {
  /** Short name for the step indicator. */
  name: string;
  title: string;
  lead: string;
  /** The step's form, as a component. */
  body: ComponentType;
  /**
   * What stops the student from leaving the step: a message, a list of problems, or null when
   * they can continue. Shown after Next is clicked. `accepted` holds warnings they chose to keep.
   */
  check?: (data: AppData, accepted: string[]) => CheckResult;
  /** A problem to show right away, without waiting for Next (e.g. a past graduation term). */
  liveCheck?: (data: AppData) => CheckResult;
}

/** A button inside a step's message. */
export type ProblemAction =
  | { label: string; kind: "accept"; id: string } // accept the warning and continue, e.g. "Keep these courses"
  | { label: string; kind: "remove"; code: string } // take a course out of next term's picks and continue ("Remove it")
  | { label: string; kind: "undo" }; // put next term's courses back to how they were before this edit

export interface StepProblem {
  text: string;
  tone?: "bad" | "warn"; // red (default) or amber
  actions?: ProblemAction[];
  /** Shown right away in an alert dialog on top, instead of under the form (usability test 1). */
  dialog?: boolean;
}

export type CheckResult = string | StepProblem[] | null | undefined;

/** Turns any check result into a list of problems (empty when the step is fine). */
export function problemsFrom(result: CheckResult): StepProblem[] {
  if (!result) return [];
  return typeof result === "string" ? [{ text: result }] : result;
}

export const STEPS: WizardStep[] = [
  {
    name: "Year",
    title: "Your year and graduation",
    lead: "Tell us where you are so we can count the terms you have left.",
    body: YearStepBody,
    check: (data) => checkYearStep(data.profile),
    liveCheck: (data) => graduationTermProblem(data.profile),
  },
  {
    name: "Program",
    title: "Your program",
    lead: "Pick your major and any concentrations or minors.",
    body: ProgramStepBody,
    check: (data) => checkProgramStep(data.profile),
  },
  {
    name: "Checklist",
    title: "Check off what you've taken",
    lead: "Mark every requirement you've already finished.",
    body: ChecklistStepBody,
  },
  {
    name: "Next term",
    title: "Pick next term's courses",
    lead: "Set a credit target, then choose from what you still need.",
    body: NextTermStepBody,
    check: (data, accepted) => checkNextTermStep(data, accepted),
  },
  {
    name: "Limits",
    title: "When can you be in class?",
    lead: '"Never" times are hard limits: no schedule will break them. "Prefer" times help rank the schedules.',
    body: LimitsStepBody,
    // S3-4: in case every course was unpicked after leaving step 4
    check: (data) => (data.plan.pickedCourseCodes.length === 0 ? "Pick at least one course for next term." : null),
  },
];
