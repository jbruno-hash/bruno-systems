"use client";
// Steps through the ranked schedules one at a time on the calendar (S3-7, S3-9).
import { useState } from "react";
import { describeException, describeMiss, softLimits } from "@/lib/scheduler";
import type { Schedule, TimeLimit } from "@/lib/types";
import WeekCalendar from "./WeekCalendar";

interface Props {
  schedules: Schedule[]; // best first
  limits: TimeLimit[];
  courseOrder: string[];
}

const arrow =
  "h-10 w-10 rounded-full border border-muted bg-surface text-xl leading-none hover:bg-page disabled:cursor-default disabled:opacity-30 disabled:hover:bg-surface";

export default function ScheduleBrowser({ schedules, limits, courseOrder }: Props) {
  const [index, setIndex] = useState(0);
  const current = schedules[Math.min(index, schedules.length - 1)];
  const position = schedules.indexOf(current);
  const softCount = softLimits(limits).length;
  const allMet = current.preferencesMet === softCount;

  return (
    <section className="mt-4 rounded-2xl border border-line bg-surface p-4">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <button className={arrow} aria-label="Previous schedule" disabled={position === 0} onClick={() => setIndex(position - 1)}>
            ‹
          </button>
          <h2 className="mx-1 text-xl font-bold" aria-live="polite">
            Schedule {position + 1} of {schedules.length}
          </h2>
          <button
            className={arrow}
            aria-label="Next schedule"
            disabled={position === schedules.length - 1}
            onClick={() => setIndex(position + 1)}
          >
            ›
          </button>
        </div>
        {softCount > 0 && (
          <span
            data-testid="badge"
            className={`rounded-full px-2.5 py-1 text-xs font-bold ${allMet ? "bg-good-soft text-good" : "bg-warn-soft text-warn"}`}
          >
            Meets {current.preferencesMet} of {softCount} preference{softCount === 1 ? "" : "s"}
          </span>
        )}
      </div>

      {schedules.length === 1 && (
        <p className="mb-3 text-sm text-muted">Only one schedule fits, so there&apos;s nothing to rank.</p>
      )}
      {current.missedPreferences.length > 0 && (
        <ul className="mb-3 flex flex-col gap-1 text-sm text-warn" aria-label="Missed preferences">
          {current.missedPreferences.map((m) => (
            <li key={m.limit.id}>{describeMiss(m)}</li>
          ))}
        </ul>
      )}

      {current.onlySectionExceptions.length > 0 && (
        <ul className="mb-3 flex flex-col gap-1 text-sm text-bad" aria-label="Only section offered">
          {current.onlySectionExceptions.map((e) => (
            <li key={`${e.section.courseCode}:${e.limit.id}`}>{describeException(e)}</li>
          ))}
        </ul>
      )}

      <WeekCalendar sections={current.sections} limits={limits} courseOrder={courseOrder} />
    </section>
  );
}
