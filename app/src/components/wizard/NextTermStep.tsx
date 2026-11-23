"use client";
// Step 4: credit target and next term's courses (S3-1, S3-2). Courses with no sections next term
// get a red dot, with a key above the list (usability test 1).
// Takes value/onChange props so the sidebar pop-ups can reuse it later.
import { findCourse } from "@/data/sections";
import { type PickRow, creditText, creditsFor, notOffered, pickRows, setPicked, totalCredits } from "@/lib/nextTerm";
import { NEXT_TERM } from "@/lib/terms";
import type { NextTermPlan, StudentProfile, TakenRequirements } from "@/lib/types";
import { fieldLabel } from "./YearStep";

interface Props {
  profile: StudentProfile;
  taken: TakenRequirements;
  manualCourses: string[];
  plan: NextTermPlan;
  onChange: (plan: NextTermPlan) => void;
}

const heading = "mt-6 mb-1 text-xs font-semibold tracking-wider text-muted uppercase";
const nameOf = (code: string) => (findCourse(code) ? `${code} · ${findCourse(code)!.title}` : code);

/** The credit target box and the running total with its bar (S3-2). Also the Credit total pop-up. */
export function CreditTarget({ plan, onChange }: { plan: NextTermPlan; onChange: (plan: NextTermPlan) => void }) {
  const total = totalCredits(plan.pickedCourseCodes);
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
 * A small red dot after a course with no sections next term (usability test 1). The course stays
 * visible and pickable, so the student knows to take it in a future term.
 */
function NotOfferedDot() {
  return (
    <span role="img" aria-label="Not offered next semester" title="Not offered next semester" className="text-xs text-bad">
      ●
    </span>
  );
}

export default function NextTermStep({ profile, taken, manualCourses, plan, onChange }: Props) {
  const rows = pickRows(profile, taken, manualCourses);
  const picked = plan.pickedCourseCodes;

  const pickBox = (code: string, row: PickRow) => (
    <label key={code} className="flex flex-1 items-center gap-2.5">
      <input
        type="checkbox"
        checked={picked.includes(code)}
        onChange={(e) => onChange(setPicked(plan, code, e.target.checked, row.kind === "chooseOne" ? row.requirement : undefined))}
      />
      {nameOf(code)}
      {notOffered([code]).length > 0 && <NotOfferedDot />}
    </label>
  );
  // Every course code the "Still needed" list shows, to know whether the key is needed.
  const listed = rows.flatMap((r) => (r.kind === "course" ? [r.code] : r.kind === "chooseOne" ? r.requirement.courseCodes : []));

  return (
    <div>
      <CreditTarget plan={plan} onChange={onChange} />

      <h2 className={heading}>Next term</h2>
      {picked.length === 0 ? (
        <p className="text-sm italic text-muted">No courses picked yet.</p>
      ) : (
        <ul aria-label="Next term" className="flex flex-col gap-1.5">
          {picked.map((code) => (
            <li key={code} className="flex items-center justify-between rounded-lg bg-accent-soft px-3 py-1.5 text-sm">
              <span>{nameOf(code)}</span>
              <span className="flex items-center gap-3">
                <span className="text-muted">{creditsFor(code)} cr</span>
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
      {rows.length === 0 && <p className="text-sm italic text-muted">Nothing left to pick.</p>}
      {notOffered(listed).length > 0 && (
        <p className="mb-1 flex items-center gap-1.5 text-xs text-muted" data-testid="not-offered-key">
          <span aria-hidden="true" className="text-bad">
            ●
          </span>
          Course not offered next semester
        </p>
      )}
      {rows.map((row) => {
        if (row.kind === "course") {
          return (
            <div key={row.code} className="flex items-center justify-between gap-3 border-b border-line py-2">
              {pickBox(row.code, row)}
              <span className="text-sm text-muted">{creditsFor(row.code)} cr</span>
            </div>
          );
        }
        if (row.kind === "category") {
          return (
            <div key={row.requirement.id} className="flex items-center justify-between gap-3 border-b border-line py-2 text-muted">
              <label className="flex items-center gap-2.5">
                <input type="checkbox" disabled />
                {row.requirement.label}
              </label>
              <span className="rounded-md border border-dashed border-line px-1.5 py-px text-xs">
                Core categories can&apos;t be scheduled in v1
              </span>
            </div>
          );
        }
        return (
          <fieldset key={row.requirement.id} className="border-b border-line py-2">
            <legend className="font-semibold">{row.requirement.label}</legend>
            <div className="mt-1 ml-6 flex flex-col gap-1 text-sm">
              {row.requirement.courseCodes.map((code) => pickBox(code, row))}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
