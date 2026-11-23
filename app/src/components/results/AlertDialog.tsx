"use client";
// A pop-up alert for a section swap (S3-10, S3-11): Acknowledge keeps the swap, Undo restores the
// previous section. It sits on top of the page so the student answers it before doing anything else.
import { useEffect, useRef } from "react";

interface Props {
  title: string;
  details: string[];
  onAcknowledge: () => void;
  onUndo: () => void;
}

export default function AlertDialog({ title, details, onAcknowledge, onUndo }: Props) {
  const acknowledge = useRef<HTMLButtonElement>(null);
  // Move keyboard focus into the alert, and let Escape mean Undo (the safe choice).
  useEffect(() => {
    acknowledge.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onUndo();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [title, onUndo]);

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
        <ul id="swap-alert-details" className="mt-2 flex flex-col gap-1 text-sm">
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
            Acknowledge
          </button>
        </div>
      </div>
    </div>
  );
}
