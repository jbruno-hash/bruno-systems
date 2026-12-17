"use client";
// Step 3: the required courses for the student's programs, and checking off what's been taken
// (S1-1 to S1-4, S1-7). Grouped by program, then by requirement group, with each group's rule in
// plain words and whether it's complete. Takes value/onChange props so the "Requirements left"
// pop-up can reuse it.
import type { ReactNode } from "react";
import { courseLabel, getCatalog } from "@/data/catalog";
import {
  type GroupResult,
  STATUS_TEXT,
  coursesForOption,
  optionText,
  programTitle,
  progressFor,
  concentrationNames,
  groupRuleText,
  isConcentrationGroup,
  takenAs,
} from "@/lib/requirements";
import type { RequirementOption, StudentProfile, TakenCourses } from "@/lib/types";
import CourseSearch from "./CourseSearch";
import { VerifyBadge } from "./ProgramStep";

interface Props {
  profile: StudentProfile;
  taken: TakenCourses;
  onChange: (taken: TakenCourses) => void;
  children?: ReactNode;
}

const tag = "ml-2 whitespace-nowrap rounded-md border px-1.5 py-px text-xs font-normal";
const STATUS_STYLE: Record<GroupResult["status"], string> = {
  complete: "border-good-soft bg-good-soft text-good",
  partial: "border-warn/40 bg-warn-soft text-warn",
  "not-started": "border-line text-muted",
  advisor: "border-dashed border-line text-muted",
  "not-needed": "border-dashed border-line text-muted",
};

export default function ChecklistStep({ profile, taken, onChange, children }: Props) {
  const catalog = getCatalog();
  const progress = progressFor(profile, taken);
  const takenSet = new Set(taken);
  const setTaken = (code: string, on: boolean) => onChange(on ? [...taken.filter((t) => t !== code), code] : taken.filter((t) => t !== code));

  /** A checkbox for one course, with "counts via ..." when an equivalent course was taken instead. */
  const courseBox = (code: string, extra?: string) => {
    const via = takenAs(code, takenSet);
    const legacy = catalog.courseByCode.get(code)?.status === "legacy";
    return (
      <label key={code} className="flex items-center gap-2">
        <input type="checkbox" checked={takenSet.has(code)} onChange={(e) => setTaken(code, e.target.checked)} />
        <span>
          {courseLabel(code)}
          {legacy && <span className={`${tag} border-dashed border-line text-muted`}>Old number</span>}
          {extra && <span className="text-muted"> · {extra}</span>}
          {via && via !== code && <span className="text-good"> · met by {via}</span>}
        </span>
      </label>
    );
  };

  /** The old numbers that count as this course (status = legacy), so students can check those off too. */
  const legacyFor = (code: string) =>
    (catalog.equivalentsOf.get(code) ?? []).filter((c) => catalog.courseByCode.get(c)?.status === "legacy");

  const optionRows = (g: GroupResult, option: RequirementOption, i: number) => {
    if (option.matchType === "TEXT" && isConcentrationGroup(g.group)) {
      const names = concentrationNames(profile);
      return (
        <p key={i} data-testid="concentration-names">
          {names.length > 0 ? names.join(", ") : "No concentration picked yet. Choose one in the Program step."}
        </p>
      );
    }
    if (option.matchType === "TEXT") {
      return (
        <p key={i} className="italic text-muted">
          {option.text}
        </p>
      );
    }
    if (option.matchType === "COURSE") {
      return (
        <div key={i} className="flex flex-col gap-1">
          {courseBox(option.codes[0])}
          {legacyFor(option.codes[0]).map((old) => (
            <div key={old} className="ml-6">
              {courseBox(old, `counts as ${option.codes[0]}`)}
            </div>
          ))}
        </div>
      );
    }
    if (option.matchType === "COURSE_SET") {
      return (
        <div key={i} className="rounded-md border border-line px-2 py-1">
          <span className="text-xs text-muted">Together: {option.text}</span>
          {option.codes.map((code) => courseBox(code))}
        </div>
      );
    }
    // RANGE, UPPER_DIV_SUBJECT, ATTRIBUTE: say what counts, show what's counted, and list the matches.
    const counted = g.counted.find((c) => c.option === option)?.codes ?? [];
    const matches = coursesForOption(option);
    return (
      <div key={i}>
        <span>{optionText(option)}</span>
        {counted.length > 0 && <span className="text-good"> · counted: {counted.join(", ")}</span>}
        <details className="ml-6">
          <summary className="cursor-pointer text-xs text-accent">Show matching courses ({matches.length})</summary>
          <div className="mt-1 flex max-h-56 flex-col gap-1 overflow-y-auto">{matches.map((code) => courseBox(code))}</div>
        </details>
      </div>
    );
  };

  // Taken courses that aren't shown in any group above (e.g. a core class), so they can be removed.
  const shown = new Set(
    progress.programs.flatMap((p) =>
      p.groups.flatMap((g) => g.group.options.flatMap((o) => (o.matchType === "COURSE" ? [...o.codes, ...legacyFor(o.codes[0])] : o.codes))),
    ),
  );
  const otherTaken = taken.filter((c) => !shown.has(c));

  return (
    <div>
      {progress.programs.length > 0 && (
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
          <span className="text-muted">Still needed</span>
          <b className="text-lg" data-testid="left-count">
            {progress.text}
          </b>
        </div>
      )}
      {progress.tooMany && (
        <p role="status" className="mt-3 rounded-lg bg-warn-soft px-3 py-2.5 text-sm text-warn">
          That&apos;s more than 6 courses a term. Check your graduation date with your advisor.
        </p>
      )}

      {children}

      {progress.programs.map(({ program, groups, rules }) => (
        <section key={program.id} aria-label={programTitle(program)} className="mt-6">
          <h2 className="text-sm font-bold tracking-wide uppercase">
            {programTitle(program)}
            <VerifyBadge program={program} />
          </h2>
          {rules.length > 0 && (
            <ul className="mt-1 list-disc pl-5 text-xs text-muted">
              {rules.map((r) => (
                <li key={r.id}>{r.text}</li>
              ))}
            </ul>
          )}
          {groups.map((g) => {
            const notes = [...new Set(g.group.options.map((o) => o.note).filter(Boolean))];
            return (
              <fieldset key={g.group.groupId} className="border-b border-line py-2" data-testid={`group-${program.id}-${g.group.groupId}`}>
                <legend className="font-semibold">
                  {g.group.label}{" "}
                  {groupRuleText(g) && (
                    <>
                      <span className="font-normal text-muted">· {groupRuleText(g)}</span>{" "}
                    </>
                  )}
                  <span className={`${tag} ${STATUS_STYLE[g.status]}`} data-testid="group-status">
                    {STATUS_TEXT[g.status]}
                  </span>
                </legend>
                <div className="mt-1 ml-6 flex flex-col gap-1 text-sm">{g.group.options.map((o, i) => optionRows(g, o, i))}</div>
                {[...notes, ...g.messages].map((note) => (
                  <p key={note} className="mt-1 ml-6 text-xs text-muted">
                    {note}
                  </p>
                ))}
              </fieldset>
            );
          })}
        </section>
      ))}

      {progress.programs.length > 0 && (
        <section className="mt-6" aria-label="Other courses you've taken">
          <h2 className="text-sm font-bold tracking-wide uppercase">Other courses you&apos;ve taken</h2>
          <p className="text-sm text-muted">
            Took a course under a different number (an honors or cross-listed version)? Add it here and it counts where it should.
          </p>
          <CourseSearch label="Add a course you've taken" added={taken} onAdd={(code) => setTaken(code, true)} />
          {otherTaken.length > 0 && (
            <div className="mt-2 flex flex-col gap-1 text-sm">{otherTaken.map((code) => courseBox(code))}</div>
          )}
        </section>
      )}
    </div>
  );
}
