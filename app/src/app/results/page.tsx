"use client";
// Results screen (Mockup 3): builds every schedule that fits and ranks it (S3-6, S3-7),
// with the quick-edit sidebar on the left (spec "Results screen").
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import SummaryBar from "@/components/results/SummaryBar";
import NoFit from "@/components/results/NoFit";
import ScheduleBrowser from "@/components/results/ScheduleBrowser";
import Sidebar from "@/components/results/Sidebar";
import { buildRankedSchedules, explainNoFit } from "@/lib/scheduler";
import { NEXT_TERM } from "@/lib/terms";
import { useAppData, useHydrated } from "@/state/store";

export default function ResultsPage() {
  const data = useAppData();
  const hydrated = useHydrated();
  const router = useRouter();
  const { plan, limits } = data;

  // design/flow.md: "Setup finished? No → send to setup"
  useEffect(() => {
    if (hydrated && !data.setupDone) router.replace("/setup");
  }, [hydrated, data.setupDone, router]);

  // Rebuild only when the picked courses or limits change.
  const schedules = useMemo(() => buildRankedSchedules(plan.pickedCourseCodes, limits), [plan.pickedCourseCodes, limits]);

  if (!hydrated || !data.setupDone) return <p className="p-8 text-muted">Opening…</p>;

  return (
    <>
      <SummaryBar plan={plan} limits={limits} />
      <main className="mx-auto grid w-full max-w-7xl gap-4 px-4 py-6 lg:grid-cols-[11rem_minmax(0,1fr)]">
        <div className="lg:pt-1">
          <Sidebar data={data} onOpen={() => {}} />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Your schedules for {NEXT_TERM}</h1>
          {schedules.length > 0 && (
            <p className="mt-1 text-muted" data-testid="fit-count">
              {schedules.length} schedule{schedules.length === 1 ? "" : "s"} fit{schedules.length === 1 ? "s" : ""}, best first
            </p>
          )}
          {schedules.length === 0 && <NoFit reason={explainNoFit(plan.pickedCourseCodes, limits)} />}
          {schedules.length > 0 && (
            <ScheduleBrowser
              // A new set of courses or limits starts again at schedule 1.
              key={JSON.stringify([plan.pickedCourseCodes, limits.map((l) => l.id)])}
              schedules={schedules}
              limits={limits}
              courseOrder={plan.pickedCourseCodes}
            />
          )}
        </div>
      </main>
    </>
  );
}
