"use client";
// "Add your courses by hand" for a program the app doesn't have yet (S1-8).
import { useState } from "react";
import { findCourse } from "@/data/sections";
import { checkManualCode } from "@/lib/manualCourses";

interface Props {
  /** The unsupported programs, e.g. ["Accounting"] or ["Spanish minor"]. */
  programs: string[];
  courses: string[];
  onAdd: (code: string) => void;
  onRemove: (code: string) => void;
}

export default function ManualCourses({ programs, courses, onAdd, onRemove }: Props) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  function add(e: React.FormEvent) {
    e.preventDefault();
    const result = checkManualCode(text, courses);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    onAdd(result.code);
    setText("");
    setError(null);
  }

  return (
    <section className="mt-4 rounded-xl border border-warn/40 bg-warn-soft p-4" aria-label="Add your courses by hand">
      {programs.map((p) => (
        <p key={p} className="text-sm text-warn">
          {p} isn&apos;t available yet.
        </p>
      ))}
      <h2 className="mt-2 font-bold">Add your courses by hand</h2>
      <p className="text-sm text-muted">Add the courses you still need. They&apos;ll be picked for next term.</p>

      <form onSubmit={add} className="mt-3 flex flex-wrap items-end gap-2">
        <div>
          <label htmlFor="manual-code" className="mb-1 block text-sm font-semibold">
            Course code
          </label>
          <input
            id="manual-code"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="BFIN 322"
            className="w-40 rounded-lg border border-muted bg-surface px-3 py-2"
          />
        </div>
        <button type="submit" className="rounded-lg border border-accent bg-accent px-4 py-2 font-semibold text-white hover:opacity-90">
          Add
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-sm text-bad">
          {error}
        </p>
      )}

      {courses.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5">
          {courses.map((code) => (
            <li key={code} className="flex items-center justify-between rounded-lg bg-surface px-3 py-1.5 text-sm">
              <span>
                {code}
                {findCourse(code) && <span className="text-muted"> · {findCourse(code)!.title}</span>}
              </span>
              <button
                onClick={() => onRemove(code)}
                aria-label={`Remove ${code}`}
                className="px-1 text-lg leading-none text-muted hover:text-bad"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
