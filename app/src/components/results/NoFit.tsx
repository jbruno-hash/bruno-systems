"use client";
// Shown when no schedule fits (S3-8): names the conflict and offers the two ways out from design/flow.md.
import { useRouter } from "next/navigation";
import type { NoFitReason } from "@/lib/scheduler";
import { updateData } from "@/state/store";

export default function NoFit({ reason }: { reason: NoFitReason | null }) {
  const router = useRouter();
  const openStep = (step: number) => {
    updateData({ wizardStep: step });
    router.push("/setup");
  };
  const btn = "rounded-lg border border-muted bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-page";

  return (
    <section role="alert" className="mt-4 rounded-2xl bg-bad-soft p-5 text-bad">
      <h2 className="text-lg font-bold">No schedule fits your hard limits</h2>
      {reason && <p className="mt-1">{reason.text}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={btn} onClick={() => openStep(4)}>
          Change courses
        </button>
        <button className={btn} onClick={() => openStep(5)}>
          Change time limits
        </button>
      </div>
    </section>
  );
}
