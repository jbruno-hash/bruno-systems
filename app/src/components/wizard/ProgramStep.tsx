"use client";
// Step 2: major, concentrations, minors (S1-1, S1-5, S1-8).
import { BA_CONCENTRATIONS, MAJORS, MINORS, SUPPORTED_MAJOR } from "@/data/program";
import { unsupportedPrograms } from "@/lib/setupChecks";
import type { StudentProfile } from "@/lib/types";
import { fieldLabel, selectBox } from "./YearStep";

interface Props {
  profile: StudentProfile;
  onChange: (profile: StudentProfile) => void;
}

const toggle = (list: string[], item: string, on: boolean) =>
  on ? [...list.filter((x) => x !== item), item] : list.filter((x) => x !== item);

function CheckboxRow({
  legend,
  options,
  chosen,
  onToggle,
}: {
  legend: string;
  options: string[];
  chosen: string[];
  onToggle: (item: string, on: boolean) => void;
}) {
  return (
    <fieldset className="mt-5">
      <legend className={fieldLabel}>{legend}</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {options.map((o) => (
          <label key={o} className="flex items-center gap-2">
            <input type="checkbox" checked={chosen.includes(o)} onChange={(e) => onToggle(o, e.target.checked)} />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function ProgramStep({ profile, onChange }: Props) {
  const unsupported = unsupportedPrograms(profile);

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
        {MAJORS.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>

      {profile.major === SUPPORTED_MAJOR && (
        <CheckboxRow
          legend="Concentrations"
          options={BA_CONCENTRATIONS}
          chosen={profile.concentrations}
          onToggle={(c, on) => onChange({ ...profile, concentrations: toggle(profile.concentrations, c, on) })}
        />
      )}

      <CheckboxRow
        legend="Minors (optional)"
        options={MINORS}
        chosen={profile.minors}
        onToggle={(m, on) => onChange({ ...profile, minors: toggle(profile.minors, m, on) })}
      />

      {unsupported.length > 0 && (
        <div className="mt-5 rounded-lg bg-warn-soft px-3 py-2.5 text-sm text-warn" role="status">
          {unsupported.map((name) => (
            <p key={name}>{name} isn&apos;t available yet.</p>
          ))}
          <p className="mt-1">You can add your courses by hand in the next step.</p>
        </div>
      )}
    </div>
  );
}
