"use client";
// A search box over every course in courses.csv, by code or title. Typing shows up to 8 matches;
// clicking one (or pressing Enter on a full code) adds it. Used to add a course already taken
// (step 3) and to add any other course to next term's plan (step 4).
import { useId, useState } from "react";
import { searchCourses } from "@/data/catalog";
import { checkManualCode } from "@/lib/manualCourses";

interface Props {
  label: string;
  /** Codes already on the list, so they aren't added twice. */
  added: string[];
  /** Courses already taken, which can't be added to next term. Leave empty on the checklist. */
  taken?: string[];
  onAdd: (code: string) => void;
}

export default function CourseSearch({ label, added, taken = [], onAdd }: Props) {
  const id = useId();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const matches = text.trim().length >= 2 ? searchCourses(text, 8) : [];

  function add(code: string) {
    const result = checkManualCode(code, added, taken);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    onAdd(result.code);
    setText("");
    setError(null);
  }

  return (
    <div className="mt-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          add(matches.length === 1 ? matches[0].code : text);
        }}
        className="flex flex-wrap items-end gap-2"
      >
        <div>
          <label htmlFor={id} className="mb-1 block text-sm font-semibold">
            {label}
          </label>
          <input
            id={id}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError(null);
            }}
            placeholder="PHIL 201 or ethics"
            autoComplete="off"
            className="w-64 rounded-lg border border-muted bg-surface px-3 py-2"
          />
        </div>
        <button type="submit" className="rounded-lg border border-accent bg-accent px-4 py-2 font-semibold text-white hover:opacity-90">
          Add
        </button>
      </form>
      {matches.length > 0 && (
        <ul aria-label="Matching courses" className="mt-1 w-full max-w-md overflow-hidden rounded-lg border border-line bg-surface text-sm">
          {matches.map((c) => (
            <li key={c.code}>
              <button type="button" onClick={() => add(c.code)} className="w-full px-3 py-1.5 text-left hover:bg-page">
                <b>{c.code}</b> · {c.title}
                <span className="text-muted"> · {c.creditsText} cr</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-bad">
          {error}
        </p>
      )}
    </div>
  );
}
