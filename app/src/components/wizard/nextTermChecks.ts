// What stops the student from leaving step 4, in the order design/flow.md gives
// (S3-3, S3-4, S3-5). Messages are the wording from specs/user-stories.md.
import { notOffered, totalCredits } from "@/lib/nextTerm";
import type { AppData } from "@/state/appData";
import type { StepProblem } from "./steps";

/**
 * What stops the student from leaving step 4 or saving the Course picker / Credit total pop-up.
 * The credit and "not offered" problems show as an alert dialog with Undo (usability test 1).
 */
export function checkNextTermStep(data: Pick<AppData, "plan">, accepted: string[]): StepProblem[] {
  const { creditTarget, pickedCourseCodes, studyingInFlorence } = data.plan;

  if (creditTarget < 1) return [{ text: "Enter a credit target for next term." }];
  if (pickedCourseCodes.length === 0) return [{ text: "Pick at least one course for next term." }];

  // S3-3: a warning only; "Keep these courses" goes on anyway. Accepting is for this total and target only.
  const total = totalCredits(pickedCourseCodes, studyingInFlorence);
  if (total !== creditTarget && !accepted.includes(creditsId(total, creditTarget))) {
    return [
      {
        tone: "warn",
        dialog: true,
        text: `You've picked ${total} credits; your target is ${creditTarget}.`,
        actions: [
          { label: "Keep these courses", kind: "accept", id: creditsId(total, creditTarget) },
          { label: "Undo", kind: "undo" },
        ],
      },
    ];
  }

  // S3-5: each course with no Spring 2027 sections must be removed before building.
  return notOffered(pickedCourseCodes, studyingInFlorence).map((code) => ({
    tone: "warn" as const,
    dialog: true,
    text: `${code} isn't offered next term.`,
    actions: [
      { label: "Remove it", kind: "remove" as const, code },
      { label: "Undo", kind: "undo" as const },
    ],
  }));
}

/** The id saved when the student keeps a credit total that doesn't match the target. */
export const creditsId = (total: number, target: number) => `credits:${total}:${target}`;
