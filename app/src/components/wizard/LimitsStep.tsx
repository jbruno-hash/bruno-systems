"use client";
// Step 5: hard limits ("Never") and soft preferences ("Prefer") (S2-1 to S2-3).
// Takes value/onChange props so the Preferences pop-up can reuse it later.
import { useState } from "react";
import { PRESETS, addLimit, fromTimeInput, makeLimit } from "@/lib/limits";
import type { Days, LimitKind, TimeLimit } from "@/lib/types";
import DescribeLimits from "./DescribeLimits";
import { fieldLabel, selectBox } from "./YearStep";

interface Props {
  limits: TimeLimit[];
  onChange: (limits: TimeLimit[]) => void;
  /** The word in the confirmation: "Saved" in setup; "Added" in the pop-up, which saves only on Save. */
  addedWord?: string;
}

const DAY_CHOICES: { value: Days; label: string }[] = [
  { value: "MTWRF", label: "Mon–Fri" },
  { value: "MWF", label: "Mon, Wed, Fri" },
  { value: "TR", label: "Tue, Thu" },
  { value: "M", label: "Mon" },
  { value: "T", label: "Tue" },
  { value: "W", label: "Wed" },
  { value: "R", label: "Thu" },
  { value: "F", label: "Fri" },
];

const BOX_NAME: Record<LimitKind, string> = { hard: "Never", soft: "Prefer" };

function LimitList({ kind, limits, onRemove }: { kind: LimitKind; limits: TimeLimit[]; onRemove: (id: string) => void }) {
  const mine = limits.filter((l) => l.kind === kind);
  const colors = kind === "hard" ? "bg-bad-soft text-bad" : "bg-warn-soft text-warn";
  return (
    <section aria-label={BOX_NAME[kind]} className="rounded-xl border border-line p-3">
      <h2 className="font-bold">{BOX_NAME[kind]}</h2>
      <p className="mb-2 text-xs text-muted">{kind === "hard" ? "Hard limits: no schedule will break them" : "Soft preferences: used to rank schedules"}</p>
      {mine.length === 0 && <p className="text-sm italic text-muted">None yet</p>}
      <ul className="flex flex-col gap-1.5">
        {mine.map((l) => (
          <li key={l.id} className={`flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-sm ${colors}`}>
            <span>{l.label}</span>
            <button onClick={() => onRemove(l.id)} aria-label={`Remove ${l.label}`} className="px-1 text-lg leading-none">
              ×
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function LimitsStep({ limits, onChange, addedWord = "Saved" }: Props) {
  const [kind, setKind] = useState<LimitKind>("hard");
  const [days, setDays] = useState<Days>("MTWRF");
  const [from, setFrom] = useState("12:00");
  const [to, setTo] = useState("13:00");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function save(limit: TimeLimit) {
    const result = addLimit(limits, limit);
    if ("error" in result) {
      setMessage({ ok: false, text: result.error });
      return;
    }
    onChange(result.limits);
    setMessage({ ok: true, text: `${addedWord} under "${BOX_NAME[limit.kind]}".` });
  }

  function addFromForm(e: React.FormEvent) {
    e.preventDefault();
    const start = fromTimeInput(from);
    const end = fromTimeInput(to);
    if (!start || !end) {
      setMessage({ ok: false, text: "Enter a start and end time." });
      return;
    }
    save(makeLimit(kind, days, start, end));
  }

  const unusedPresets = PRESETS.filter((p) => !limits.some((l) => l.id === p.id));

  return (
    <div>
      <DescribeLimits limits={limits} onChange={onChange} />
      <div className="grid gap-4 sm:grid-cols-2">
        <LimitList kind="hard" limits={limits} onRemove={(id) => onChange(limits.filter((l) => l.id !== id))} />
        <LimitList kind="soft" limits={limits} onRemove={(id) => onChange(limits.filter((l) => l.id !== id))} />
      </div>

      {unusedPresets.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Quick add:</span>
          {unusedPresets.map((p) => (
            <button
              key={p.id}
              onClick={() => save(p)}
              className="rounded-full border border-muted bg-surface px-3 py-1 font-semibold hover:bg-page"
            >
              + {p.label}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={addFromForm} className="mt-5 grid grid-cols-2 items-end gap-3 sm:grid-cols-[repeat(4,1fr)_auto]">
        <div>
          <label htmlFor="limit-kind" className={fieldLabel}>
            Type
          </label>
          <select id="limit-kind" className={selectBox} value={kind} onChange={(e) => setKind(e.target.value as LimitKind)}>
            <option value="hard">Never</option>
            <option value="soft">Prefer free</option>
          </select>
        </div>
        <div>
          <label htmlFor="limit-days" className={fieldLabel}>
            Days
          </label>
          <select id="limit-days" className={selectBox} value={days} onChange={(e) => setDays(e.target.value)}>
            {DAY_CHOICES.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="limit-from" className={fieldLabel}>
            From
          </label>
          <input id="limit-from" type="time" className={selectBox} value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label htmlFor="limit-to" className={fieldLabel}>
            To
          </label>
          <input id="limit-to" type="time" className={selectBox} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <button
          type="submit"
          className="col-span-2 rounded-lg border border-accent bg-accent px-4 py-2 font-semibold text-white hover:opacity-90 sm:col-span-1"
        >
          Add
        </button>
      </form>

      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={`mt-3 rounded-lg px-3 py-2.5 text-sm ${message.ok ? "bg-good-soft text-good" : "bg-bad-soft text-bad"}`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
