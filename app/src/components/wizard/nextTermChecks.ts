// What stops the student from leaving step 4, in the order design/flow.md gives
// (S3-3, S3-4, S3-5). Messages are the wording from specs/user-stories.md.
import { notOffered, setPicked, totalCredits } from "@/lib/nextTerm";
import type { AppData } from "@/state/appData";
import { updateData } from "@/state/store";
import type { StepProblem } from "./steps";

/** Takes a course out of next term's picks ("Remove it"). */
export function removePick(code: string): void {
  updateData((d) => ({ plan: setPicked(d.plan, code, false) }));
}

/**
 * `remove` is what "Remove it" does. By default it changes the saved data; a sidebar pop-up
 * passes its own so it changes only the pop-up's draft.
 */
export function checkNextTermStep(
  data: Pick<AppData, "plan">,
  accepted: string[],
  remove: (code: string) => void = removePick,
): StepProblem[] {
  const { creditTarget, pickedCourseCodes } = data.plan;

  if (creditTarget < 1) return [{ text: "Enter a credit target for next term." }];
  if (pickedCourseCodes.length === 0) return [{ text: "Pick at least one course for next term." }];

  // S3-3: a warning only; "Keep these courses" goes on anyway.
  const total = totalCredits(pickedCourseCodes);
  if (total !== creditTarget && !accepted.includes("credits")) {
    return [
      {
        tone: "warn",
        text: `You've picked ${total} credits; your target is ${creditTarget}.`,
        actions: [
          { label: "Keep these courses", kind: "accept", id: "credits" },
          { label: "Change courses", kind: "dismiss" },
        ],
      },
    ];
  }

  // S3-5: each course with no Spring 2027 sections must be removed before building.
  return notOffered(pickedCourseCodes).map((code) => ({
    tone: "warn" as const,
    text: `${code} isn't offered next term.`,
    actions: [{ label: "Remove it", kind: "run" as const, run: () => remove(code) }],
  }));
}
