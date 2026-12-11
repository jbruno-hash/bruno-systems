"use client";
// Step 2: major, concentrations, minors (S1-1, S1-5), from programs.csv.
// International Business can only be a second concentration; minors for non-business students are
// hidden; programs marked VERIFY get a "Verify with your advisor" badge.
import { concentrationChoices, majorChoices, minorChoices, secondOnlyProblem, toggleConcentration } from "@/lib/programs";
import { ACCOUNTING, VERIFY_TEXT } from "@/lib/requirements";
import type { Program, StudentProfile } from "@/lib/types";
import { fieldLabel, selectBox } from "./YearStep";

interface Props {
  profile: StudentProfile;
  onChange: (profile: StudentProfile) => void;
}

/** The small "Verify with your advisor" badge, with the reason from programs.csv as a tooltip. */
export function VerifyBadge({ program }: { program: Program }) {
  if (!program.verify) return null;
  return (
    <span
      title={program.notes || undefined}
      className="ml-1.5 whitespace-nowrap rounded-md border border-warn/40 bg-warn-soft px-1.5 py-px text-xs text-warn"
    >
      {VERIFY_TEXT}
    </span>
  );
}

function ProgramBoxes({
  legend,
  programs,
  chosen,
  onToggle,
  disabledReason,
}: {
  legend: string;
  programs: Program[];
  chosen: string[];
  onToggle: (id: string, on: boolean) => void;
  disabledReason?: (program: Program) => string | null;
}) {
  return (
    <fieldset className="mt-5">
      <legend className={fieldLabel}>{legend}</legend>
      <div className="grid gap-x-5 gap-y-2 sm:grid-cols-2">
        {programs.map((p) => {
          const reason = !chosen.includes(p.id) ? disabledReason?.(p) : null;
          return (
            <label key={p.id} className={`flex items-start gap-2 ${reason ? "text-muted" : ""}`} title={reason ?? undefined}>
              <input
                type="checkbox"
                className="mt-1"
                checked={chosen.includes(p.id)}
                disabled={!!reason}
                onChange={(e) => onToggle(p.id, e.target.checked)}
              />
              <span>
                {p.name}
                <VerifyBadge program={p} />
                {reason && <span className="block text-xs">{reason}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function ProgramStep({ profile, onChange }: Props) {
  const majors = majorChoices();
  const concentrations = concentrationChoices(profile.major);
  const major = majors.find((m) => m.id === profile.major);

  return (
    <div>
      <label htmlFor="major" className={fieldLabel}>
        Major
      </label>
      <select
        id="major"
        className={`${selectBox} sm:w-1/2`}
        value={profile.major}
        // Concentrations belong to one major, so changing the major clears them.
        onChange={(e) => onChange({ ...profile, major: e.target.value, concentrations: [] })}
      >
        <option value="">Choose…</option>
        {majors.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>
      {major && <VerifyBadge program={major} />}

      {concentrations.length > 0 && (
        <ProgramBoxes
          legend={profile.major === ACCOUNTING ? "Concentration (optional)" : "Concentrations (one or more)"}
          programs={concentrations}
          chosen={profile.concentrations}
          onToggle={(id, on) => onChange({ ...profile, concentrations: toggleConcentration(profile, id, on) })}
          disabledReason={(p) => secondOnlyProblem(profile, p)}
        />
      )}

      {profile.major && (
        <ProgramBoxes
          legend="Minors (optional)"
          programs={minorChoices()}
          chosen={profile.minors}
          onToggle={(id, on) =>
            onChange({ ...profile, minors: on ? [...profile.minors.filter((m) => m !== id), id] : profile.minors.filter((m) => m !== id) })
          }
        />
      )}
    </div>
  );
}
