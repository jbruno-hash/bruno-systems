"use client";
// Step 1: year and expected graduation term (S1-5, S1-6).
import { graduationTermProblem } from "@/lib/setupChecks";
import { GRADUATION_TERMS, NEXT_TERM, graduationLabel, termsLeft } from "@/lib/terms";
import type { StudentProfile, Term, Year } from "@/lib/types";

const YEARS: Year[] = ["First-year", "Sophomore", "Junior", "Senior"];

export const fieldLabel = "mb-1 block text-sm font-semibold";
export const selectBox = "w-full rounded-lg border border-muted bg-surface px-3 py-2";

interface Props {
  profile: StudentProfile;
  onChange: (profile: StudentProfile) => void;
}

export default function YearStep({ profile, onChange }: Props) {
  // The "Pick a graduation term after Fall 2026." message is shown by the wizard (liveCheck in steps.tsx).
  const left = profile.graduationTerm && !graduationTermProblem(profile) ? termsLeft(profile.graduationTerm) : 0;

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="year" className={fieldLabel}>
            Year
          </label>
          <select
            id="year"
            className={selectBox}
            value={profile.year}
            onChange={(e) => onChange({ ...profile, year: e.target.value as Year | "" })}
          >
            <option value="">Choose…</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="graduation" className={fieldLabel}>
            Expected graduation
          </label>
          <select
            id="graduation"
            className={selectBox}
            value={profile.graduationTerm}
            onChange={(e) => onChange({ ...profile, graduationTerm: e.target.value as Term | "" })}
          >
            <option value="">Choose…</option>
            {GRADUATION_TERMS.map((t) => (
              <option key={t} value={t}>
                {graduationLabel(t)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {left > 0 && profile.graduationTerm && (
        <p className="mt-4 rounded-lg bg-good-soft px-3 py-2.5 text-sm text-good">
          {left} term{left === 1 ? "" : "s"} left: {NEXT_TERM}
          {left > 1 ? ` through ${profile.graduationTerm}` : ""}
        </p>
      )}
    </div>
  );
}
