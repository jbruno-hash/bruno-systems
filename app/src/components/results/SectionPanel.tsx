"use client";
// Right panel (Mockup 3, FR-11): every course in the shown schedule with all of its sections,
// each with its times, instructor and location. Clicking a different section swaps it in.
// There's no seat or enrollment data on purpose: this is a planning tool.
import { findCourse, sectionsFor } from "@/data/catalog";
import { meetingsText } from "@/lib/time";
import type { Section } from "@/lib/types";
import { COURSE_COLORS } from "./WeekCalendar";

interface Props {
  /** The sections in the shown schedule, one per course. */
  sections: Section[];
  courseOrder: string[];
  /** Course codes whose shown section is an "Only section offered" exception. */
  onlySectionCourses: string[];
  onSwap: (section: Section) => void;
  florence?: boolean;
}

const titleOf = (code: string) => findCourse(code)?.title ?? "";
const locations = (s: Section) => [...new Set(s.meetings.map((m) => m.location).filter(Boolean))].join("; ");

export default function SectionPanel({ sections, courseOrder, onlySectionCourses, onSwap, florence = false }: Props) {
  return (
    <aside aria-label="Sections" className="flex flex-col gap-3">
      <h3 className="text-sm font-bold uppercase tracking-wide text-muted">Sections</h3>
      {sections.map((current) => {
        const code = current.courseCode;
        const [bg, fg] = COURSE_COLORS[Math.max(0, courseOrder.indexOf(code)) % COURSE_COLORS.length];
        const options = sectionsFor(code, florence);
        return (
          <section key={code} aria-label={code} className="rounded-xl border border-line p-3">
            <div className="mb-2 flex items-center gap-2">
              <i className="inline-block h-3 w-3 rounded-sm" style={{ background: bg, border: `2px solid ${fg}` }} />
              <b className="text-sm">{code}</b>
              <span className="truncate text-xs text-muted">{titleOf(code)}</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {options.map((s) => {
                const chosen = s.crn === current.crn;
                return (
                  <button
                    key={s.crn}
                    aria-pressed={chosen}
                    aria-label={`${code}-${s.sectionId}, ${meetingsText(s)}`}
                    disabled={chosen}
                    onClick={() => onSwap(s)}
                    className={`rounded-lg border px-2.5 py-1.5 text-left text-xs ${
                      chosen ? "border-accent bg-accent-soft font-semibold text-accent" : "border-line bg-surface hover:bg-page"
                    }`}
                  >
                    {s.sectionId} · {meetingsText(s)}
                    <span className="block font-normal text-muted">
                      {[s.instructor, locations(s), `CRN ${s.crn}`].filter(Boolean).join(" · ")}
                    </span>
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
