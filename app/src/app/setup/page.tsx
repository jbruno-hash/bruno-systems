"use client";
// The setup wizard (Mockup 1): five steps with Back and Next on each.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { type StepProblem, STEPS, problemsFrom } from "@/components/wizard/steps";
import { updateData, useAppData } from "@/state/store";

const btn = "rounded-lg border px-4 py-2 font-semibold";

export default function SetupPage() {
  const data = useAppData();
  const router = useRouter();
  // After the student clicks Next once, the step's check runs on every change,
  // so its message updates or disappears as soon as they fix the field.
  const [triedNext, setTriedNext] = useState(false);
  // Warnings the student chose to accept on this step, e.g. "credits" after "Keep these courses".
  const [accepted, setAccepted] = useState<string[]>([]);

  const stepNumber = Math.min(Math.max(data.wizardStep, 1), STEPS.length); // 1 to 5
  const step = STEPS[stepNumber - 1];
  const isLast = stepNumber === STEPS.length;
  const StepBody = step.body; // a component, so each step's form keeps its own React state

  const problemsNow = (acceptedIds: string[]) => problemsFrom(step.check?.(data, acceptedIds));

  // Live problems show right away; the step's check shows after Next is clicked. Same text shows once.
  const shown: StepProblem[] = [];
  for (const p of [...problemsFrom(step.liveCheck?.(data)), ...(triedNext ? problemsNow(accepted) : [])]) {
    if (!shown.some((q) => q.text === p.text)) shown.push(p);
  }

  function goTo(n: number) {
    setTriedNext(false);
    setAccepted([]);
    updateData({ wizardStep: n });
    window.scrollTo(0, 0);
  }

  function next(acceptedIds = accepted) {
    if (problemsNow(acceptedIds).length > 0) {
      setTriedNext(true);
      return;
    }
    if (isLast) {
      // Finishing step 5: everything is already saved as the student typed, so mark setup done and open results.
      updateData({ setupDone: true });
      router.push("/results");
      return;
    }
    goTo(stepNumber + 1);
  }

  function runAction(action: NonNullable<StepProblem["actions"]>[number]) {
    if (action.kind === "accept") {
      const ids = [...accepted, action.id];
      setAccepted(ids);
      next(ids); // e.g. "Keep these courses": go on unless something else is wrong
    } else if (action.kind === "dismiss") {
      setTriedNext(false);
    } else {
      action.run();
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-6 pb-12">
      <ol className="mb-6 flex gap-1.5" aria-label="Setup steps">
        {STEPS.map((s, i) => {
          const n = i + 1;
          const state = n === stepNumber ? "now" : n < stepNumber ? "done" : "later";
          return (
            <li key={s.name} className="flex-1">
              <button
                onClick={() => goTo(n)}
                disabled={state !== "done"}
                aria-current={state === "now" ? "step" : undefined}
                className={`w-full border-b-4 px-1 py-2 text-center text-sm ${
                  state === "now"
                    ? "border-accent font-bold text-accent"
                    : state === "done"
                      ? "cursor-pointer border-good text-ink hover:bg-good-soft"
                      : "border-line text-muted"
                }`}
              >
                {state === "done" && <span className="text-good">✓ </span>}
                {n}. {s.name}
              </button>
            </li>
          );
        })}
      </ol>

      <main className="rounded-2xl border border-line bg-surface p-6">
        <p className="text-sm font-semibold text-muted">
          Step {stepNumber} of {STEPS.length}
        </p>
        <h1 className="mt-1 text-2xl font-bold">{step.title}</h1>
        <p className="mt-1 mb-5 text-muted">{step.lead}</p>

        <StepBody key={stepNumber} />

        {shown.map((p) => (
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
                    onClick={() => runAction(a)}
                    className="rounded-md border border-muted bg-surface px-2.5 py-1 text-sm font-semibold text-ink hover:bg-page"
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        <div className="mt-6 flex flex-wrap justify-between gap-3">
          <button
            onClick={() => goTo(stepNumber - 1)}
            className={`${btn} border-muted bg-surface text-ink hover:bg-page ${stepNumber === 1 ? "invisible" : ""}`}
          >
            ← Back
          </button>
          <button onClick={() => next()} className={`${btn} border-accent bg-accent text-white hover:opacity-90`}>
            {isLast ? "Build my schedule →" : "Next →"}
          </button>
        </div>
      </main>
    </div>
  );
}
