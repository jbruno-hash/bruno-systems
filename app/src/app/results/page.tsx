"use client";
// Results screen. For now (Task 18) a summary of the setup; Tasks 19–25 build and show the schedules.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { findCourse } from "@/data/sections";
import { creditText, totalCredits } from "@/lib/nextTerm";
import { NEXT_TERM } from "@/lib/terms";
import { useAppData, useHydrated } from "@/state/store";

export default function ResultsPage() {
  const data = useAppData();
  const hydrated = useHydrated();
  const router = useRouter();

  // design/flow.md: "Setup finished? No → send to setup"
  useEffect(() => {
    if (hydrated && !data.setupDone) router.replace("/setup");
  }, [hydrated, data.setupDone, router]);

  if (!hydrated || !data.setupDone) return <p className="p-8 text-muted">Opening…</p>;

  const { plan, limits } = data;
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold">Your schedules for {NEXT_TERM}</h1>
      <p className="mt-2 rounded-lg bg-accent-soft px-3 py-2.5 text-sm text-accent">
        Setup is saved. Building and ranking schedules arrives in Tasks 19–25.
      </p>

      <section className="mt-6 rounded-2xl border border-line bg-surface p-5">
        <h2 className="font-bold">
          Next term · {creditText(totalCredits(plan.pickedCourseCodes), plan.creditTarget)}
        </h2>
        <ul className="mt-2 list-disc pl-5 text-sm">
          {plan.pickedCourseCodes.map((code) => (
            <li key={code}>
              {code}
              {findCourse(code) && <span className="text-muted"> · {findCourse(code)!.title}</span>}
            </li>
          ))}
        </ul>

        <h2 className="mt-4 font-bold">Time limits</h2>
        {limits.length === 0 ? (
          <p className="text-sm italic text-muted">None</p>
        ) : (
          <ul className="mt-2 list-disc pl-5 text-sm">
            {limits.map((l) => (
              <li key={l.id}>
                {l.kind === "hard" ? "Never: " : "Prefer: "}
                {l.label}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link href="/setup" className="mt-6 inline-block rounded-lg border border-muted bg-surface px-4 py-2 font-semibold hover:bg-page">
        ← Edit setup
      </Link>
    </main>
  );
}
