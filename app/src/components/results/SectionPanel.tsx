"use client";
// Right panel (Mockup 3, FR-11): every course in the shown schedule with all of its sections.
// Clicking a different section swaps it into the shown schedule.
import { COURSES, sectionsFor } from "@/data/sections";
import { daysText } from "@/lib/time";
import type { Section } from "@/lib/types";
import { COURSE_COLORS } from "./WeekCalendar";

interface Props {
  /** The sections in the shown schedule, one per course. */
  sections: Section[];
  courseOrder: string[];
  /** Course codes whose shown section is an "Only section offered" exception. */
  onlySectionCourses: string[];
  onSwap: (section: Section) => void;
}

const titleOf = (code: string) => COURSES.find((c) => c.code === code)?.title ?? "";
const timeText = (s: Section) => `${daysText(s.days)} ${s.startTime.replace(/ (AM|PM)$/, "")}–${s.endTime}`;

export default function SectionPanel({ sections, courseOrder, onlySectionCourses, onSwap }: Props) {
  return (
    <aside aria-label="Sections" className="flex flex-col gap-3">
      <h3 className="text-sm font-bold uppercase tracking-wide text-muted">Sections</h3>
      {sections.map((current) => {
        const code = current.courseCode;
        const [bg, fg] = COURSE_COLORS[Math.max(0, courseOrder.indexOf(code)) % COURSE_COLORS.length];
        const options = sectionsFor(code);
        return (
          <section key={code} aria-label={code} className="rounded-xl border border-line p-3">
            <div className="mb-2 flex items-center gap-2">
              <i className="inline-block h-3 w-3 rounded-sm" style={{ background: bg, border: `2px solid ${fg}` }} />
              <b className="text-sm">{code}</b>
              <span className="truncate text-xs text-muted">{titleOf(code)}</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {options.map((s) => {
                const chosen = s.sectionId === current.sectionId;
                return (
                  <button
                    key={s.sectionId}
                    aria-pressed={chosen}
                    aria-label={`${code}-${s.sectionId}, ${timeText(s)}`}
                    disabled={chosen}
                    onClick={() => onSwap(s)}
                    className={`rounded-lg border px-2.5 py-1.5 text-left text-xs ${
                      chosen ? "border-accent bg-accent-soft font-semibold text-accent" : "border-line bg-surface hover:bg-page"
                    }`}
                  >
                    {s.sectionId} · {timeText(s)}
                  </button>
                );
              })}
            </div>
            {options.length === 1 && (
              <p className="mt-1.5 text-xs text-muted">
                {onlySectionCourses.includes(code) ? <span className="font-semibold text-bad">* Only section offered</span> : "Only one section"}
              </p>
            )}
          </section>
        );
      })}
    </aside>
  );
}
