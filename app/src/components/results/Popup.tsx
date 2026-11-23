"use client";
// A small pop-up for quick edits from the sidebar (S3-13). The parent decides what Save and
// Cancel do: Save may keep the pop-up open to show a problem; Cancel (or Escape) throws the edits away.
import { type ReactNode, useEffect, useRef } from "react";
import ProblemList from "@/components/wizard/ProblemList";
import type { ProblemAction, StepProblem } from "@/components/wizard/steps";

interface Props {
  title: string;
  children: ReactNode;
  onSave: () => void;
  onCancel: () => void;
  problems?: StepProblem[];
  onAction?: (a: ProblemAction) => void;
  /** False while an alert is open on top, so Escape closes only the alert. */
  escapeCancels?: boolean;
}

export default function Popup({ title, children, onSave, onCancel, problems = [], onAction = () => {}, escapeCancels = true }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);

  // Move keyboard focus into the pop-up when it opens.
  useEffect(() => {
    heading.current?.focus();
  }, []);

  // Escape means Cancel.
  useEffect(() => {
    if (!escapeCancels) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel, escapeCancels]);

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-ink/40 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="popup-title"
        className="flex max-h-[calc(100vh-2rem)] w-full max-w-xl flex-col rounded-2xl bg-surface shadow-xl"
      >
        <h2 id="popup-title" ref={heading} tabIndex={-1} className="border-b border-line px-5 py-3 text-lg font-bold outline-none">
          {title}
        </h2>
        <div className="overflow-y-auto px-5 py-4">
          {children}
          <ProblemList problems={problems} onAction={onAction} />
        </div>
        <div className="flex justify-end gap-2 border-t border-line px-5 py-3">
          <button onClick={onCancel} className="rounded-lg border border-muted bg-surface px-4 py-2 font-semibold text-ink hover:bg-page">
            Cancel
          </button>
          <button onClick={onSave} className="rounded-lg border border-accent bg-accent px-4 py-2 font-semibold text-white hover:opacity-90">
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
