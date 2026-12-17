// A Monday–Friday week showing one schedule (Mockup 3), plus Saturday/Sunday when a class meets then.
// Each meeting of a section is a colored block (a section that meets twice has two blocks);
// sections with no set time (online, internship) are listed under the calendar.
// Hard limits are red stripes; soft preferences are an amber tint.
// A course's only section that breaks a hard limit is marked "* Only section offered".
// Classes that overlap (only after an acknowledged swap) sit side by side with a red outline.
import { sectionName } from "@/data/catalog";
import { sectionHitsLimit } from "@/lib/limits";
import { isOnlySection } from "@/lib/scheduler";
import { ALL_DAYS, DAY_NAMES, WEEK_DAYS, dayLetters, formatTime, toMinutes } from "@/lib/time";
import type { Meeting, Section, TimeLimit } from "@/lib/types";

const HOUR_HEIGHT = 48; // pixels per hour

/** One block on the calendar: one meeting of one section. */
export interface Block {
  section: Section;
  meeting: Meeting;
  startTime: Meeting["startTime"];
  endTime: Meeting["endTime"];
}

/** Every meeting of every section, as blocks. Sections with no set time have none. */
export function blocksOf(sections: Section[]): Block[] {
  return sections.flatMap((section) =>
    section.meetings.map((meeting) => ({ section, meeting, startTime: meeting.startTime, endTime: meeting.endTime })),
  );
}

/** Background and text colors per course, from Mockup 3. */
export const COURSE_COLORS: [string, string][] = [
  ["#dce8f8", "#1f4e8c"],
  ["#d9f0ec", "#17675b"],
  ["#ebe3f7", "#5b3a94"],
  ["#fbe6d4", "#9a4a0c"],
  ["#f8dfe6", "#9b2c4d"],
  ["#e8eccf", "#55601a"],
];

/** The hours shown: at least 8 AM–9 PM, stretched to fit any class outside that. */
export function visibleRange(sections: Section[]): { start: number; end: number } {
  const meetings = sections.flatMap((s) => s.meetings);
  const starts = meetings.map((m) => toMinutes(m.startTime));
  const ends = meetings.map((m) => toMinutes(m.endTime));
  return {
    start: Math.min(8 * 60, ...starts.map((m) => Math.floor(m / 60) * 60)),
    end: Math.max(21 * 60, ...ends.map((m) => Math.ceil(m / 60) * 60)),
  };
}

/** Where a class sits across its day's column: column `col` of `cols` equal columns. */
export interface Slot {
  col: number;
  cols: number;
}

/** Anything with a start and end: a calendar block. */
type Timed = { startTime: Meeting["startTime"]; endTime: Meeting["endTime"] };

const clash = (a: Timed, b: Timed) =>
  toMinutes(a.startTime) < toMinutes(b.endTime) && toMinutes(b.startTime) < toMinutes(a.endTime);

/**
 * Lays out one day's classes. Classes that don't overlap anything get the full width.
 * A group of overlapping classes shares the width, each in the first column that is free at its start time.
 */
export function layoutDay<T extends Timed>(blocks: T[]): Map<T, Slot> {
  const sorted = [...blocks].sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
  const slots = new Map<T, Slot>();
  let group: T[] = [];
  let groupEnd = -1;
  const columns = new Map<T, number>();

  const closeGroup = () => {
    const cols = Math.max(1, ...group.map((s) => columns.get(s)! + 1));
    for (const s of group) slots.set(s, { col: columns.get(s)!, cols });
    group = [];
  };

  for (const s of sorted) {
    if (group.length > 0 && toMinutes(s.startTime) >= groupEnd) closeGroup();
    let col = 0;
    while (group.some((g) => columns.get(g) === col && clash(g, s))) col++;
    columns.set(s, col);
    group.push(s);
    groupEnd = group.length === 1 ? toMinutes(s.endTime) : Math.max(groupEnd, toMinutes(s.endTime));
  }
  if (group.length > 0) closeGroup();
  return slots;
}

interface Props {
  sections: Section[];
  limits: TimeLimit[];
  /** The picked courses in order, so each course keeps the same color. */
  courseOrder: string[];
  florence?: boolean;
}

/** Text lines in a class box: 11px text on 12px lines, inside 2px of padding top and bottom. */
const LINE_HEIGHT = 12;
const BOX_PADDING = 4;

/**
 * The "Overlap" / "Only section offered" line goes under the course code, section and time, so it
 * shows only when the box has room for it: a narrow box (laptop) needs 4 lines, a wide one 3.
 * Too short a box keeps it in the hover text, the red outline and the "*" after the course code.
 */
function statusLineClass(top: number, bottom: number): string {
  const lines = Math.floor((bottom - top - BOX_PADDING) / LINE_HEIGHT);
  if (lines >= 4) return "block";
  if (lines === 3) return "hidden @min-[6.75rem]:block";
  return "hidden";
}

export default function WeekCalendar({ sections, limits, courseOrder, florence = false }: Props) {
  const range = visibleRange(sections);
  const blocks = blocksOf(sections);
  // Mon–Fri always; Sat and Sun only when a class meets then.
  const days = WEEK_DAYS.filter((d) => ALL_DAYS.includes(d) || blocks.some((b) => dayLetters(b.meeting.days).includes(d)));
  const untimed = sections.filter((s) => s.meetings.length === 0);
  const height = ((range.end - range.start) / 60) * HOUR_HEIGHT;
  const y = (minutes: number) => ((Math.min(Math.max(minutes, range.start), range.end) - range.start) / 60) * HOUR_HEIGHT;
  const hours = Array.from({ length: (range.end - range.start) / 60 + 1 }, (_, i) => range.start + i * 60);
  const colorOf = (code: string) => COURSE_COLORS[Math.max(0, courseOrder.indexOf(code)) % COURSE_COLORS.length];
  const soft = limits.filter((l) => l.kind === "soft");
  const hard = limits.filter((l) => l.kind === "hard");

  return (
    <div>
      <div
        role="group"
        aria-label="Weekly calendar"
        className="grid gap-x-1 sm:gap-x-1.5"
        style={{ gridTemplateColumns: `2.75rem repeat(${days.length}, minmax(0, 1fr))` }}
      >
        <div />
        {days.map((d) => (
          <div key={d} className="pb-2 text-center text-sm font-bold">
            {DAY_NAMES[d]}
          </div>
        ))}

        <div className="relative text-[11px] text-muted" style={{ height }}>
          {hours.map((h) => (
            <span key={h} className="absolute right-1.5 -translate-y-1/2 whitespace-nowrap" style={{ top: y(h) }}>
              {formatTime(h).replace(":00", "")}
            </span>
          ))}
        </div>

        {days.map((d) => (
          <div
            key={d}
            data-testid={`day-${d}`}
            className="relative border-l border-line"
            style={{
              height,
              backgroundImage: "linear-gradient(var(--color-line) 1px, transparent 1px)",
              backgroundSize: `100% ${HOUR_HEIGHT}px`,
            }}
          >
            {limits
              .filter((l) => dayLetters(l.days).includes(d))
              .map((l) => {
                const top = y(toMinutes(l.startTime));
                const bottom = y(toMinutes(l.endTime));
                if (bottom <= top) return null;
                return (
                  <div
                    key={l.id}
                    data-testid={`${l.kind}-shade`}
                    title={l.label}
                    className={`absolute inset-x-0 ${l.kind === "soft" ? "border-t-2 border-dashed border-warn bg-warn-soft/60" : ""}`}
                    style={{
                      top,
                      height: bottom - top,
                      ...(l.kind === "hard" && {
                        backgroundImage: "repeating-linear-gradient(45deg, #f3dede 0 6px, #fbeeee 6px 12px)",
                      }),
                    }}
                  />
                );
              })}

            {(() => {
              const today = blocks.filter((b) => dayLetters(b.meeting.days).includes(d));
              const slots = layoutDay(today);
              return today.map((b) => {
                const s = b.section;
                const [bg, fg] = colorOf(s.courseCode);
                const { col, cols } = slots.get(b)!;
                const overlaps = cols > 1 && today.some((o) => o !== b && clash(o, b));
                const top = y(toMinutes(b.startTime));
                const one = { ...s, meetings: [b.meeting] }; // this meeting only, for the limit checks
                const missesPreference = soft.some((l) => sectionHitsLimit(one, l));
                const onlySection = isOnlySection(s, florence) && hard.some((l) => sectionHitsLimit(one, l));
                return (
                  <div
                    key={`${s.crn}:${b.meeting.days}:${b.startTime}`}
                    data-testid="class-block"
                    aria-label={`${sectionName(s)}, ${DAY_NAMES[d]} ${b.startTime}–${b.endTime}`}
                    className={`@container absolute inset-x-0.5 overflow-hidden rounded-md border-l-4 px-1.5 py-0.5 text-[11px] leading-[12px] sm:inset-x-1 ${
                      overlaps || onlySection
                        ? "outline-2 -outline-offset-2 outline-bad"
                        : missesPreference
                          ? "outline-2 -outline-offset-2 outline-warn"
                          : ""
                    }`}
                    title={[
                      overlaps && "Overlaps another class",
                      onlySection && "* Only section offered",
                      `${sectionName(s)} · ${b.startTime}–${b.endTime}`,
                      s.instructor,
                      b.meeting.location,
                    ]
                      .filter(Boolean)
                      .join("\n")}
                    style={{
                      top,
                      height: y(toMinutes(b.endTime)) - top,
                      background: bg,
                      borderColor: fg,
                      color: fg,
                      ...(cols > 1 && { left: `calc(${(col / cols) * 100}% + 2px)`, width: `calc(${100 / cols}% - 4px)`, right: "auto" }),
                    }}
                  >
                    <b className="block truncate">
                      {s.courseCode}
                      {onlySection && " *"}
                    </b>
                    {/* Wide box: "02 · 9:05–9:55 AM" on one line. Narrow box: "02", then "9:05–9:55". */}
                    <span className="hidden truncate sm:block">
                      {s.sectionId}
                      <span className="hidden @min-[6.75rem]:inline">
                        {" · "}
                        {b.startTime.replace(/ (AM|PM)$/, "")}–{b.endTime}
                      </span>
                    </span>
                    <span className="hidden truncate sm:block @min-[6.75rem]:hidden">
                      {b.startTime.replace(/ (AM|PM)$/, "")}–{b.endTime.replace(/ (AM|PM)$/, "")}
                    </span>
                    {(onlySection || overlaps) && (
                      <span className={`truncate font-semibold ${overlaps ? "text-bad" : ""} ${statusLineClass(top, y(toMinutes(b.endTime)))}`}>
                        {overlaps ? (
                          "Overlap"
                        ) : (
                          // As long as the box is wide enough for: "* Only section offered", "* Only section", "* Only one".
                          <>
                            <span className="@min-[7.25rem]:hidden @min-[4.75rem]:hidden">* Only one</span>
                            <span className="hidden @min-[4.75rem]:inline @min-[7.25rem]:hidden">* Only section</span>
                            <span className="hidden @min-[7.25rem]:inline">* Only section offered</span>
                          </>
                        )}
                      </span>
                    )}
                  </div>
                );
              });
            })()}
          </div>
        ))}
      </div>

      {untimed.length > 0 && (
        <div className="mt-3 text-sm" data-testid="no-set-time">
          <b>No set meeting time</b> (never conflicts):{" "}
          {untimed.map((s) => `${sectionName(s)} (${s.scheduleType}${s.instructor ? `, ${s.instructor}` : ""})`).join("; ")}
        </div>
      )}

      {limits.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
          {limits.map((l) => (
            <span key={l.id} className="flex items-center gap-1.5">
              <i
                className={`inline-block h-2.5 w-4 rounded-sm ${l.kind === "soft" ? "border-t-2 border-dashed border-warn bg-warn-soft" : ""}`}
                style={l.kind === "hard" ? { backgroundImage: "repeating-linear-gradient(45deg, #f3dede 0 4px, #fbeeee 4px 8px)" } : undefined}
              />
              {l.kind === "hard" ? "Never" : "Prefer"}: {l.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
