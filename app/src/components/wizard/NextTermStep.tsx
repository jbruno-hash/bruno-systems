"use client";
// Step 4: credit target and next term's courses (S3-1, S3-2). The "Still needed" list comes from the
// open requirement groups, plus any course added from the course search.
// - A course with no Spring 2027 section is labeled "Not offered Spring 2027" (red dot, usability test 1).
// - A course whose prerequisites look unmet can't be picked; "See Zagweb" prerequisites only warn.
// - "I'm studying in Florence" switches every list and schedule to Florence sections.
// Takes value/onChange props so the sidebar pop-ups can reuse it.
import {
  NOT_OFFERED_TEXT,
  type PickGroup,
  creditText,
  creditsFor,
  nameOf,
  pickGroups,
  pickStatus,
  setPicked,
  totalCredits,
} from "@/lib/nextTerm";
import { NEXT_TERM } from "@/lib/terms";
import type { NextTermPlan, StudentProfile, TakenCourses } from "@/lib/types";
import ManualCourses from "./ManualCourses";
import { fieldLabel } from "./YearStep";

interface Props {
  profile: StudentProfile;
  taken: TakenCourses;
  manualCourses: string[];
  plan: NextTermPlan;
  onChange: (plan: NextTermPlan) => void;
  /** When given, shows "Add another course" (setup step 4 and the Course picker pop-up). */
  onManualCourses?: (courses: string[], plan: NextTermPlan) => void;
}

const heading = "mt-6 mb-1 text-xs font-semibold tracking-wider text-muted uppercase";

/** The credit target box and the running total with its bar (S3-2). Also the Credit total pop-up. */
export function CreditTarget({ plan, onChange }: { plan: NextTermPlan; onChange: (plan: NextTermPlan) => void }) {
  const total = totalCredits(plan.pickedCourseCodes, plan.studyingInFlorence);
  const percent = plan.creditTarget > 0 ? Math.min(100, (total / plan.creditTarget) * 100) : 0;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="credit-target" className={`${fieldLabel} mb-0`}>
          Credit target for {NEXT_TERM}
        </label>
        <input
          id="credit-target"
          type="number"
          min={1}
          max={24}
          value={plan.creditTarget || ""}
          onChange={(e) => onChange({ ...plan, creditTarget: Math.max(0, Math.min(24, Number(e.target.value) || 0)) })}
          className="w-20 rounded-lg border border-muted bg-surface px-3 py-2"
        />
      </div>
      <p className="mt-3 text-lg font-bold" data-testid="credit-total">
        {creditText(total, plan.creditTarget)}
      </p>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
        <div className="h-full bg-accent" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

/**
 * "Not offered Spring 2027" after a course with no sections next term (usability test 1). The
 * course stays visible and pickable, so the student knows to take it in a future term.
 */
function NotOffered() {
  return (
    <span className="whitespace-nowrap text-xs text-bad" data-testid="not-offered">
      <span aria-hidden="true">● </span>
      {NOT_OFFERED_TEXT}
    </span>
  );
}

export default function NextTermStep({ profile, taken, manualCourses, plan, onChange, onManualCourses }: Props) {
  const florence = plan.studyingInFlorence;
  const groups = pickGroups(profile, taken, manualCourses, florence);
  const picked = plan.pickedCourseCodes;

  const pickRow = (code: string, group: PickGroup) => {
    const status = pickStatus(code, taken, picked, florence);
    const isPicked = picked.includes(code);
    return (
      <div key={code} className="flex items-center justify-between gap-3 border-b border-line py-2">
        <label className={`flex flex-1 flex-wrap items-center gap-x-2.5 gap-y-0.5 ${status.canPick || isPicked ? "" : "text-muted"}`}>
          <input
            type="checkbox"
            checked={isPicked}
            disabled={!status.canPick && !isPicked}
            onChange={(e) => onChange(setPicked(plan, code, e.target.checked, group.pickOne ? group.codes : undefined))}
          />
          {nameOf(code)}
          {!status.offered && <NotOffered />}
          {status.prereqs.state === "missing" && (
            <span className="text-xs text-bad" title={status.prereqs.text}>
              Needs {status.prereqs.needs}
            </span>
          )}
          {status.prereqs.state === "unknown" && (
            <span className="text-xs text-warn" title={status.prereqs.text}>
              Check prerequisites in Zagweb
            </span>
          )}
        </label>
        <span className="text-sm text-muted">{creditsFor(code, florence)} cr</span>
      </div>
    );
  };

  return (
    <div>
      <CreditTarget plan={plan} onChange={onChange} />

      <label className="mt-4 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={florence} onChange={(e) => onChange({ ...plan, studyingInFlorence: e.target.checked })} />
        I&apos;m studying in Florence in {NEXT_TERM} (show Florence sections instead of main campus)
      </label>

      <h2 className={heading}>Next term</h2>
      {picked.length === 0 ? (
        <p className="text-sm italic text-muted">No courses picked yet.</p>
      ) : (
        <ul aria-label="Next term" className="flex flex-col gap-1.5">
          {picked.map((code) => (
            <li key={code} className="flex items-center justify-between rounded-lg bg-accent-soft px-3 py-1.5 text-sm">
              <span>{nameOf(code)}</span>
              <span className="flex items-center gap-3">
                <span className="text-muted">{creditsFor(code, florence)} cr</span>
                <button
                  onClick={() => onChange(setPicked(plan, code, false))}
                  aria-label={`Remove ${code} from next term`}
                  className="px-1 text-lg leading-none text-muted hover:text-bad"
                >
                  ×
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <h2 className={heading}>Still needed</h2>
      {groups.length === 0 && <p className="text-sm italic text-muted">Nothing left to pick.</p>}
      {groups.map((group) => (
        <section key={group.key} aria-label={group.title} className="mt-3">
          <h3 className="text-sm font-semibold">
            {group.title}
            {group.rule && <span className="font-normal text-muted"> · {group.rule}</span>}
          </h3>
          <div className="ml-2 text-sm">{group.codes.map((code) => pickRow(code, group))}</div>
        </section>
      ))}

      {onManualCourses && (
        <ManualCourses
          courses={manualCourses}
          taken={taken}
          // An added course is also picked for next term (if its prerequisites look met); removing it unpicks it.
          onAdd={(code) =>
            onManualCourses(
              [...manualCourses, code],
              pickStatus(code, taken, picked, florence).canPick ? { ...plan, pickedCourseCodes: [...picked.filter((c) => c !== code), code] } : plan,
            )
          }
          onRemove={(code) =>
            onManualCourses(
              manualCourses.filter((c) => c !== code),
              { ...plan, pickedCourseCodes: picked.filter((c) => c !== code) },
            )
          }
        />
      )}
    </div>
  );
}
