"use client";
// The public holidays that fall during the term being planned, under the schedule calendar.
// Gets them from the app's own server route (/api/holidays), which calls the holiday API.
import { useEffect, useState } from "react";
import {
  HOLIDAY_FAILURE_MESSAGES,
  type Holiday,
  SERVER_UNREACHABLE_MESSAGE,
  formatHolidayDate,
  holidaysBetween,
  parseHolidays,
} from "@/lib/holidays";
import { TERM_DATES } from "@/lib/terms";
import type { Term } from "@/lib/types";

type State = { status: "loading" } | { status: "ready"; holidays: Holiday[] } | { status: "error"; message: string };

async function loadHolidays(year: string): Promise<State> {
  let response: Response;
  try {
    response = await fetch(`/api/holidays?year=${year}`);
  } catch {
    return { status: "error", message: SERVER_UNREACHABLE_MESSAGE };
  }
  const body: unknown = await response.json().catch(() => null);
  const fields = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  if (!response.ok) {
    // The route explains what went wrong (down, slow, or unexpected).
    return { status: "error", message: typeof fields.error === "string" ? fields.error : HOLIDAY_FAILURE_MESSAGES.down };
  }
  const holidays = parseHolidays(fields.holidays);
  return holidays ? { status: "ready", holidays } : { status: "error", message: HOLIDAY_FAILURE_MESSAGES.unexpected };
}

export default function HolidaysInTerm({ term }: { term: Term }) {
  const dates = TERM_DATES[term];
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0); // "Try again" bumps this to fetch again

  useEffect(() => {
    if (!dates) return;
    let cancelled = false;
    loadHolidays(dates.start.slice(0, 4)).then((next) => {
      if (!cancelled) setState(next);
    });
    return () => {
      cancelled = true; // the student left the page or retried; ignore this answer
    };
  }, [dates, attempt]);

  if (!dates) return null; // no dates for this term yet

  const retry = () => {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  };

  const inTerm = state.status === "ready" ? holidaysBetween(state.holidays, dates.start, dates.end) : [];

  return (
    <section aria-labelledby="holidays-heading" className="mt-6 rounded-xl border border-line bg-surface p-4" data-testid="holidays">
      <h3 id="holidays-heading" className="font-bold">
        Holidays during {term}
      </h3>
      <p className="text-sm text-muted">
        {formatHolidayDate(dates.start, true)} – {formatHolidayDate(dates.end, true)} (approximate term dates) · US public holidays
      </p>

      {state.status === "loading" && <p className="mt-2 text-sm text-muted">Checking for holidays…</p>}

      {state.status === "error" && (
        <div role="status" className="mt-2 flex flex-wrap items-center gap-3 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">
          <span>{state.message}</span>
          <button onClick={retry} className="font-semibold underline hover:no-underline">
            Try again
          </button>
        </div>
      )}

      {state.status === "ready" && inTerm.length === 0 && <p className="mt-2 text-sm">No public holidays fall during this term.</p>}

      {state.status === "ready" && inTerm.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1 text-sm">
          {inTerm.map((h) => (
            <li key={`${h.date}-${h.name}`}>
              <span className="inline-block w-24 font-semibold">{formatHolidayDate(h.date)}</span>
              {h.name}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
