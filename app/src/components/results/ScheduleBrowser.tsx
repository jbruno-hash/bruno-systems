"use client";
// Steps through the ranked schedules one at a time on the calendar (S3-7, S3-9),
// and lets the student swap sections in the shown schedule from the right panel (FR-11).
// A swap that overlaps a class or breaks a limit/preference shows an alert (S3-10, S3-11).
// The star in the corner adds the shown schedule, swaps included, to Favorites (S3-12).
import { useState } from "react";
import { isFavorite, toggleFavorite } from "@/lib/favorites";
import { describeException, describeMiss, softLimits, toSchedule } from "@/lib/scheduler";
import { checkSwap, swapAlerts, type SwapAlert } from "@/lib/swap";
import type { Schedule, Section, TimeLimit } from "@/lib/types";
import { updateData, useAppData } from "@/state/store";
import AlertDialog from "./AlertDialog";
import SectionPanel from "./SectionPanel";
import WeekCalendar from "./WeekCalendar";

interface Props {
  schedules: Schedule[]; // best first
  limits: TimeLimit[];
  courseOrder: string[];
  /** Showing one favorite (S3-12): no arrows, and the heading says "Favorite schedule". */
  favorite?: boolean;
  /** Studying in Florence: sections come from the Florence campus. */
  florence?: boolean;
}

const arrow =
  "h-10 w-10 rounded-full border border-muted bg-surface text-xl leading-none hover:bg-page disabled:cursor-default disabled:opacity-30 disabled:hover:bg-surface";

export default function ScheduleBrowser({ schedules, limits, courseOrder, favorite = false, florence = false }: Props) {
  const [index, setIndex] = useState(0);
  // Swapped sections, by schedule position. Each ranked schedule keeps its own swaps while you browse.
  const [edits, setEdits] = useState<Record<number, Section[]>>({});
  const position = Math.min(index, schedules.length - 1);
  const edited = edits[position];
  // An edited schedule is re-checked so its misses and exceptions stay accurate.
  const current = edited ? toSchedule(edited, limits, florence) : schedules[position];

  // A swap waiting on its alerts: the swap is already on the calendar, and Undo puts `previous` back.
  const [pending, setPending] = useState<{ position: number; previous?: Section[]; alerts: SwapAlert[] } | null>(null);

  const swap = (section: Section) => {
    const check = checkSwap(current.sections, section, limits);
    const alerts = swapAlerts(section, check);
    if (alerts.length > 0) setPending({ position, previous: edited, alerts });
    setEdits((e) => ({ ...e, [position]: check.sections }));
  };

  // Acknowledge: on to the next alert, or keep the swap after the last one.
  const acknowledge = () => setPending((p) => (p && p.alerts.length > 1 ? { ...p, alerts: p.alerts.slice(1) } : null));

  // Undo: restore the sections from before the swap.
  const undo = () => {
    if (!pending) return;
    const { position: at, previous } = pending;
    setEdits((e) => {
      const rest = { ...e };
      delete rest[at];
      return previous ? { ...rest, [at]: previous } : rest;
    });
    setPending(null);
  };

  const { favorites } = useAppData();
  const starred = isFavorite(favorites, current.sections);
  const toggleStar = () => updateData((d) => ({ favorites: toggleFavorite(d.favorites, current) }));

  const softCount = softLimits(limits).length;
  const allMet = current.preferencesMet === softCount;

  return (
    <section className="mt-4 rounded-2xl border border-line bg-surface p-4">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        {favorite ? (
          <h2 className="text-xl font-bold" aria-live="polite">
            Favorite schedule
            {edited && " (edited)"}
          </h2>
        ) : (
          <div className="flex items-center gap-2">
            <button
              className={arrow}
              aria-label="Previous schedule"
              disabled={position === 0}
              onClick={() => setIndex(position - 1)}
            >
              ‹
            </button>
            <h2 className="mx-1 text-xl font-bold" aria-live="polite">
              Schedule {position + 1} of {schedules.length}
              {edited && " (edited)"}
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
        )}
        {softCount > 0 && (
          <span
            data-testid="badge"
            className={`rounded-full px-2.5 py-1 text-xs font-bold ${allMet ? "bg-good-soft text-good" : "bg-warn-soft text-warn"}`}
          >
            Meets {current.preferencesMet} of {softCount} preference{softCount === 1 ? "" : "s"}
          </span>
        )}
        <button
          onClick={toggleStar}
          aria-pressed={starred}
          aria-label={starred ? "Remove from favorites" : "Add to favorites"}
          title={starred ? "Remove from favorites" : "Add to favorites"}
          className={`ml-auto h-10 w-10 rounded-full border text-2xl leading-none ${
            starred ? "border-warn bg-warn-soft text-warn" : "border-muted bg-surface text-muted hover:bg-page"
          }`}
        >
          {starred ? "★" : "☆"}
        </button>
      </div>

      {!favorite && schedules.length === 1 && (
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

      {pending && (
        <AlertDialog
          title={pending.alerts[0].title}
          details={pending.alerts[0].details}
          onAcknowledge={acknowledge}
          onUndo={undo}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_15rem]">
        <WeekCalendar sections={current.sections} limits={limits} courseOrder={courseOrder} florence={florence} />
        <SectionPanel
          sections={current.sections}
          courseOrder={courseOrder}
          onlySectionCourses={current.onlySectionExceptions.map((e) => e.section.courseCode)}
          onSwap={swap}
          florence={florence}
        />
      </div>
    </section>
  );
}
