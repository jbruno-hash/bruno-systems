// The five setup steps, in the order specs/v1-spec.md gives them.
// Tasks 9–17 fill in each step's body and its check.
import type { ReactNode } from "react";
import type { AppData } from "@/state/appData";

export interface WizardStep {
  /** Short name for the step indicator. */
  name: string;
  title: string;
  lead: string;
  /** The step's form. */
  body: () => ReactNode;
  /** Returns a message when the student can't continue yet, or null when they can. */
  check?: (data: AppData) => string | null;
}

const comingSoon = (task: string) =>
  function ComingSoon() {
    return (
      <p className="rounded-lg border border-dashed border-line p-4 text-sm italic text-muted">
        This step&apos;s form arrives in {task}.
      </p>
    );
  };

export const STEPS: WizardStep[] = [
  {
    name: "Year",
    title: "Your year and graduation",
    lead: "Tell us where you are so we can count the terms you have left.",
    body: comingSoon("Task 9"),
  },
  {
    name: "Program",
    title: "Your program",
    lead: "Pick your major and any concentrations or minors.",
    body: comingSoon("Task 10"),
  },
  {
    name: "Checklist",
    title: "Check off what you've taken",
    lead: "Mark every requirement you've already finished.",
    body: comingSoon("Task 12"),
  },
  {
    name: "Next term",
    title: "Pick next term's courses",
    lead: "Set a credit target, then choose from what you still need.",
    body: comingSoon("Task 14"),
  },
  {
    name: "Limits",
    title: "When can you be in class?",
    lead: '"Never" times are hard limits: no schedule will break them. "Prefer" times help rank the schedules.',
    body: comingSoon("Task 17"),
  },
];
