"use client";
// Shows one step problem in an alert dialog on top, right away (usability test 1): e.g.
// "You've picked 12 credits; your target is 15." with "Keep these courses" and "Undo".
import AlertDialog from "@/components/results/AlertDialog";
import type { ProblemAction, StepProblem } from "./steps";

interface Props {
  problem: StepProblem;
  onAction: (action: ProblemAction) => void;
  /** Escape closes the alert and leaves the courses as they are, so the student can keep editing. */
  onClose: () => void;
}

export default function ProblemDialog({ problem, onAction, onClose }: Props) {
  const actions = problem.actions ?? [];
  const main = actions.find((a) => a.kind !== "undo");
  const undo = actions.find((a) => a.kind === "undo");
  return (
    <AlertDialog
      title={problem.text}
      details={[]}
      acknowledgeLabel={main?.label ?? "OK"}
      onAcknowledge={() => (main ? onAction(main) : onClose())}
      onUndo={() => (undo ? onAction(undo) : onClose())}
      onEscape={onClose}
    />
  );
}
