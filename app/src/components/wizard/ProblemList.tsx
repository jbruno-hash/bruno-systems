"use client";
// The red or amber messages under a form, with their buttons (e.g. "Keep these courses").
// Used by the setup wizard and the sidebar pop-ups.
import type { ProblemAction, StepProblem } from "./steps";

export default function ProblemList({ problems, onAction }: { problems: StepProblem[]; onAction: (a: ProblemAction) => void }) {
  return (
    <>
      {problems.map((p) => (
        <div
          key={p.text}
          role="alert"
          className={`mt-4 rounded-lg px-3 py-2.5 text-sm ${p.tone === "warn" ? "bg-warn-soft text-warn" : "bg-bad-soft text-bad"}`}
        >
          <p>{p.text}</p>
          {p.actions && (
            <div className="mt-2 flex flex-wrap gap-2">
              {p.actions.map((a) => (
                <button
                  key={a.label}
                  onClick={() => onAction(a)}
                  className="rounded-md border border-muted bg-surface px-2.5 py-1 text-sm font-semibold text-ink hover:bg-page"
                >
                  {a.label}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </>
  );
}
