"use client";
// Step 3: check off requirements already taken (S1-1 to S1-4, S1-7).
// Takes value/onChange props so the "Requirements left" pop-up can reuse it later.
import type { ReactNode } from "react";
import { findCourse } from "@/data/sections";
import { GROUP_HEADINGS, isDone, optionId, progressFor } from "@/lib/requirements";
import type { Requirement, RequirementGroup, StudentProfile, TakenRequirements } from "@/lib/types";

interface Props {
  profile: StudentProfile;
  taken: TakenRequirements;
  onChange: (taken: TakenRequirements) => void;
  /** Extra content under the count (Task 13 puts "add courses by hand" here). */
  children?: ReactNode;
}

const tag = "ml-2 whitespace-nowrap rounded-md border px-1.5 py-px text-xs";

/** "BFIN 322" -> "BFIN 322 · Intermediate Finance" when the sample data has a title. */
function withTitle(code: string, label = code): string {
  const title = label === code ? findCourse(code)?.title : undefined;
  return title ? `${label} · ${title}` : label;
}

export default function ChecklistStep({ profile, taken, onChange, children }: Props) {
  const progress = progressFor(profile, taken);
  const toggle = (id: string, on: boolean) => onChange(on ? [...taken.filter((t) => t !== id), id] : taken.filter((t) => t !== id));

  const groups = new Map<RequirementGroup, Requirement[]>();
  for (const r of progress.requirements) groups.set(r.group, [...(groups.get(r.group) ?? []), r]);

  return (
    <div>
      {progress.requirements.length > 0 && (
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

      {[...groups].map(([group, reqs]) => (
        <section key={group}>
          <h2 className="mt-6 mb-1 text-xs font-semibold tracking-wider text-muted uppercase">{GROUP_HEADINGS[group]}</h2>
          {reqs.map((r) =>
            r.type === "chooseOne" ? (
              <fieldset key={r.id} className="border-b border-line py-2">
                <legend className="font-semibold">
                  {r.label}
                  {isDone(r, taken) && <span className={`${tag} border-good-soft bg-good-soft text-good`}>Done</span>}
                </legend>
                <div className="mt-1 ml-6 flex flex-col gap-1 text-sm">
                  {r.courseCodes.map((code) => {
                    const id = optionId(r, code);
                    return (
                      <label key={id} className="flex items-center gap-2">
                        <input type="checkbox" checked={taken.includes(id)} onChange={(e) => toggle(id, e.target.checked)} />
                        {withTitle(code)}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ) : (
              <label key={r.id} className="flex items-center gap-2.5 border-b border-line py-2">
                <input type="checkbox" checked={taken.includes(r.id)} onChange={(e) => toggle(r.id, e.target.checked)} />
                <span>
                  {r.type === "course" ? withTitle(r.courseCodes[0], r.label) : r.label}
                  {r.type === "category" && <span className={`${tag} border-dashed border-line text-muted`}>Core category</span>}
                </span>
              </label>
            ),
          )}
        </section>
      ))}
    </div>
  );
}
