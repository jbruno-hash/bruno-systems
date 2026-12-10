"use client";
// "Describe your times in your own words": asks the server's AI helper to pre-fill the
// Never/Prefer form (specs/ai-feature.md). The student checks and edits the result below it.
import { useState } from "react";
import {
  AI_SERVER_UNREACHABLE_MESSAGE,
  MAX_DESCRIPTION_LENGTH,
  NOTHING_FOUND_MESSAGE,
  type ParsedLimits,
  toTimeLimits,
} from "@/lib/aiLimits";
import type { TimeLimit } from "@/lib/types";
import { fieldLabel, selectBox } from "./YearStep";

interface Props {
  limits: TimeLimit[];
  onChange: (limits: TimeLimit[]) => void;
}

type Message = { ok: boolean; text: string; extra?: string[] };

export default function DescribeLimits({ limits, onChange }: Props) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  async function fillIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      let response: Response;
      try {
        response = await fetch("/api/parse-limits", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
      } catch {
        setMessage({ ok: false, text: AI_SERVER_UNREACHABLE_MESSAGE });
        return;
      }
      const body = (await response.json().catch(() => null)) as (ParsedLimits & { error?: string }) | null;
      if (!response.ok || !body || !Array.isArray(body.limits)) {
        setMessage({ ok: false, text: body?.error ?? AI_SERVER_UNREACHABLE_MESSAGE });
        return;
      }

      const notUnderstood = body.notUnderstood ?? [];
      if (body.limits.length === 0) {
        setMessage({ ok: false, text: NOTHING_FOUND_MESSAGE, extra: notUnderstood.map((p) => `Not understood: "${p}"`) });
        return;
      }

      const { limits: merged, added, skipped } = toTimeLimits(body.limits, limits);
      if (added > 0) onChange(merged);
      const extra = [
        ...(skipped > 0 ? [`Skipped ${skipped} that ${skipped === 1 ? "was" : "were"} already there or didn't make sense.`] : []),
        ...notUnderstood.map((p) => `Not understood: "${p}"`),
      ];
      setMessage(
        added > 0
          ? { ok: true, text: `Added ${added} limit${added === 1 ? "" : "s"}. Check them below before you build.`, extra }
          : { ok: false, text: "Nothing new to add: those limits are already in the form.", extra },
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={fillIn} aria-busy={loading} className="mb-5 rounded-xl border border-line p-3">
      <label htmlFor="describe-limits" className={fieldLabel}>
        Describe your times in your own words
      </label>
      <textarea
        id="describe-limits"
        className={`${selectBox} min-h-16`}
        placeholder="e.g. No classes before 10, and I'd rather be done by 3 on Fridays"
        maxLength={MAX_DESCRIPTION_LENGTH}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="mt-2 flex items-center justify-between gap-3">
        <span className="text-xs text-muted">The AI fills in the form below. You can change anything it adds.</span>
        <button
          type="submit"
          disabled={loading || text.trim() === ""}
          className="rounded-lg border border-accent bg-accent px-4 py-2 font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Reading your preferences…" : "Fill in for me"}
        </button>
      </div>

      {message && (
        <div
          role={message.ok ? "status" : "alert"}
          className={`mt-3 rounded-lg px-3 py-2.5 text-sm ${message.ok ? "bg-good-soft text-good" : "bg-bad-soft text-bad"}`}
        >
          <p>{message.text}</p>
          {message.extra && message.extra.length > 0 && (
            <ul className="mt-1 list-disc pl-5">
              {message.extra.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}
