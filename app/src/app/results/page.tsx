"use client";
// Results screen (Mockup 3): builds every schedule that fits and ranks it (S3-6, S3-7),
// with the quick-edit sidebar on the left (spec "Results screen").
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import SummaryBar from "@/components/results/SummaryBar";
import FavoritesList from "@/components/results/FavoritesList";
import HolidaysInTerm from "@/components/results/HolidaysInTerm";
import NoFit from "@/components/results/NoFit";
import ScheduleBrowser from "@/components/results/ScheduleBrowser";
import QuickEdit from "@/components/results/QuickEdit";
import Sidebar, { type PopupKind } from "@/components/results/Sidebar";
import { scheduleKey } from "@/lib/favorites";
import { MAX_SCHEDULES, buildRankedSchedules, explainNoFit, toSchedule } from "@/lib/scheduler";
import { NEXT_TERM } from "@/lib/terms";
import type { Schedule } from "@/lib/types";
import { useAppData, useHydrated } from "@/state/store";

export default function ResultsPage() {
  const data = useAppData();
  const hydrated = useHydrated();
  const router = useRouter();
  const { plan, limits } = data;
  const florence = plan.studyingInFlorence;
  // Which sidebar pop-up is open, and how many times one was saved (each save rebuilds the schedules).
  const [open, setOpen] = useState<PopupKind | null>(null);
  const [saves, setSaves] = useState(0);
  const close = useCallback(() => setOpen(null), []);
  // The favorite shown on the calendar instead of the ranked schedules, if any (S3-12).
  const [viewing, setViewing] = useState<Schedule | null>(null);

  // design/flow.md: "Setup finished? No → send to setup"
  useEffect(() => {
    if (hydrated && !data.setupDone) router.replace("/setup");
  }, [hydrated, data.setupDone, router]);

  // Rebuild only when the picked courses or limits change.
  const schedules = useMemo(
    () => buildRankedSchedules(plan.pickedCourseCodes, limits, florence),
    [plan.pickedCourseCodes, limits, florence],
  );

  if (!hydrated || !data.setupDone) return <p className="p-8 text-muted">Opening…</p>;

  return (
    <>
      <SummaryBar plan={plan} limits={limits} />
      <main className="mx-auto grid w-full max-w-7xl gap-4 px-4 py-6 lg:grid-cols-[11rem_minmax(0,1fr)]">
        <div className="lg:pt-1">
          <FavoritesList favorites={data.favorites} showing={viewing} onShow={setViewing} />
          <Sidebar data={data} onOpen={setOpen} />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Your schedules for {NEXT_TERM}</h1>
          {viewing ? (
            <>
              <button onClick={() => setViewing(null)} className="mt-1 font-semibold text-accent hover:underline">
                ← Back to ranked schedules
              </button>
              <ScheduleBrowser
                key={scheduleKey(viewing.sections)}
                favorite
                // Re-checked against the current limits, so its misses are up to date.
                schedules={[toSchedule(viewing.sections, limits, florence)]}
                limits={limits}
                florence={florence}
                courseOrder={[...plan.pickedCourseCodes, ...viewing.sections.map((x) => x.courseCode)]}
              />
            </>
          ) : (
            <>
              {schedules.length > 0 && (
                <p className="mt-1 text-muted" data-testid="fit-count">
                  {schedules.length === MAX_SCHEDULES
                    ? `Showing the first ${MAX_SCHEDULES.toLocaleString()} schedules that fit, best first. Add a limit to narrow them down.`
                    : `${schedules.length} schedule${schedules.length === 1 ? "" : "s"} fit${schedules.length === 1 ? "s" : ""}, best first`}
                </p>
              )}
              {schedules.length === 0 && <NoFit reason={explainNoFit(plan.pickedCourseCodes, limits, florence)} />}
              {schedules.length > 0 && (
                <ScheduleBrowser
                  // New courses or limits, or a pop-up save, start again at schedule 1.
                  key={JSON.stringify([plan.pickedCourseCodes, limits.map((l) => l.id), florence, saves])}
                  schedules={schedules}
                  limits={limits}
                  florence={florence}
                  courseOrder={plan.pickedCourseCodes}
                />
              )}
            </>
          )}
          <HolidaysInTerm term={NEXT_TERM} />
        </div>
      </main>
      {open && <QuickEdit kind={open} onClose={close} onSaved={() => setSaves((n) => n + 1)} />}
    </>
  );
}
