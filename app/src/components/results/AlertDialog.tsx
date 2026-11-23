"use client";
// A small alert on top of the page, answered before doing anything else.
// Section swaps (S3-10, S3-11): Acknowledge keeps the swap, Undo restores the previous section.
// Next term's checks (usability test 1): "Keep these courses" or "Remove it", and Undo.
import { useEffect, useRef } from "react";

interface Props {
  title: string;
  details: string[];
  onAcknowledge: () => void;
  onUndo: () => void;
  /** The main button's label. */
  acknowledgeLabel?: string;
  /** What Escape does. Undo unless given. */
  onEscape?: () => void;
}

export default function AlertDialog({ title, details, onAcknowledge, onUndo, acknowledgeLabel = "Acknowledge", onEscape }: Props) {
  const acknowledge = useRef<HTMLButtonElement>(null);
  // Move keyboard focus into the alert when it opens or changes.
  useEffect(() => {
    acknowledge.current?.focus();
  }, [title]);

  // Escape means Undo (the safe choice) unless the caller says otherwise.
  const escape = onEscape ?? onUndo;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && escape();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [escape]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="swap-alert-title"
        aria-describedby="swap-alert-details"
        className="w-full max-w-md rounded-2xl bg-surface p-5 shadow-xl"
      >
        <h2 id="swap-alert-title" className="text-lg font-bold text-bad">
          {title}
        </h2>
        <ul id="swap-alert-details" className="mt-2 flex flex-col gap-1 text-sm empty:hidden">
          {details.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={onUndo}
            className="rounded-lg border border-muted bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-page"
          >
            Undo
          </button>
          <button
            ref={acknowledge}
            onClick={onAcknowledge}
            className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90"
          >
            {acknowledgeLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
