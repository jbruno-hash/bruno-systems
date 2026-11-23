"use client";
// The setup wizard (Mockup 1): five steps with Back and Next on each.
import { useRouter } from "next/navigation";
import { useState } from "react";
import ProblemDialog from "@/components/wizard/ProblemDialog";
import ProblemList from "@/components/wizard/ProblemList";
import { type ProblemAction, type StepProblem, STEPS, problemsFrom } from "@/components/wizard/steps";
import { removePickFrom } from "@/lib/nextTerm";
import { getData, updateData, useAppData } from "@/state/store";

const btn = "rounded-lg border px-4 py-2 font-semibold";

export default function SetupPage() {
  const data = useAppData();
  const router = useRouter();
  // After the student clicks Next once, the step's check runs on every change,
  // so its message updates or disappears as soon as they fix the field.
  const [triedNext, setTriedNext] = useState(false);
  // Warnings the student chose to accept on this step, e.g. "credits" after "Keep these courses".
  const [accepted, setAccepted] = useState<string[]>([]);
  // Next term's courses as they were when the student arrived on this step: what Undo puts back.
  const [startPlan, setStartPlan] = useState(() => getData().plan);

  const stepNumber = Math.min(Math.max(data.wizardStep, 1), STEPS.length); // 1 to 5
  const step = STEPS[stepNumber - 1];
  const isLast = stepNumber === STEPS.length;
  const StepBody = step.body; // a component, so each step's form keeps its own React state

  // Reads the data fresh, so a check right after "Remove it" sees the change.
  const problemsNow = (acceptedIds: string[]) => problemsFrom(step.check?.(getData(), acceptedIds));

  // Live problems show right away; the step's check shows after Next is clicked. Same text shows once.
  // A problem marked `dialog` shows on top in an alert instead (usability test 1), one at a time.
  const checked = triedNext ? problemsNow(accepted) : [];
  const shown: StepProblem[] = [];
  for (const p of [...problemsFrom(step.liveCheck?.(data)), ...checked.filter((c) => !c.dialog)]) {
    if (!shown.some((q) => q.text === p.text)) shown.push(p);
  }
  const dialogProblem = checked.find((c) => c.dialog);

  function goTo(n: number) {
    setTriedNext(false);
    setAccepted([]);
    setStartPlan(getData().plan);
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

  function runAction(action: ProblemAction) {
    if (action.kind === "accept") {
      const ids = [...accepted, action.id];
      setAccepted(ids);
      next(ids); // e.g. "Keep these courses": go on unless something else is wrong
    } else if (action.kind === "remove") {
      updateData((d) => ({ plan: removePickFrom(d.plan, action.code) }));
      next(); // "Remove it": go on unless something else is wrong
    } else {
      updateData({ plan: startPlan }); // "Undo"
      setTriedNext(false);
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

        <ProblemList problems={shown} onAction={runAction} />
        {dialogProblem && <ProblemDialog problem={dialogProblem} onAction={runAction} onClose={() => setTriedNext(false)} />}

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
