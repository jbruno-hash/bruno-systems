// The "Describe your times" AI helper (specs/ai-feature.md): the schema the model's answer must
// match, the messages for each way it can fail, and turning its answer into form limits.
// Kept free of any API calls so it is easy to test.
import { z } from "zod";
import { addLimit, fromTimeInput, makeLimit } from "./limits";
import type { TimeLimit } from "./types";

/** 24-hour "HH:MM", e.g. "09:00", "17:30". */
const TIME_24H = /^([01]\d|2[0-3]):[0-5]\d$/;
/** Weekday letters in order, at least one: "MTWRF", "TR", "F". */
const DAYS = /^(?=.)M?T?W?R?F?$/;

export const ParsedLimitSchema = z.object({
  kind: z.enum(["hard", "soft"]),
  days: z.string().regex(DAYS),
  start: z.string().regex(TIME_24H),
  end: z.string().regex(TIME_24H),
});

/** What the model must send back. The server checks it with Zod before using it (AI-6). */
export const ParsedLimitsSchema = z.object({
  limits: z.array(ParsedLimitSchema),
  notUnderstood: z.array(z.string()),
});

export type ParsedLimit = z.infer<typeof ParsedLimitSchema>;
export type ParsedLimits = z.infer<typeof ParsedLimitsSchema>;

export const MAX_DESCRIPTION_LENGTH = 500;

/** The ways the AI helper can fail, each with its own message for the student (AI-6). */
export type AiFailure = "not-configured" | "api" | "bad-output" | "bad-request";

export const AI_FAILURE_MESSAGES: Record<AiFailure, string> = {
  "not-configured": "The AI helper isn't set up yet. You can still add limits by hand below.",
  api: "The AI helper couldn't be reached just now. Try again in a minute, or add limits by hand below.",
  "bad-output": "The AI helper sent back something the app couldn't use. Try rewording, or add limits by hand below.",
  "bad-request": `Type your time preferences first (up to ${MAX_DESCRIPTION_LENGTH} characters).`,
};

/** AI-5: shown when the text had no class-time preferences in it. */
export const NOTHING_FOUND_MESSAGE = "I couldn't find any class-time preferences in that. Try something like 'no classes before 9'.";

/** Shown when the browser can't reach the app's own server at all. */
export const AI_SERVER_UNREACHABLE_MESSAGE = "Couldn't reach the app's server. Check your internet connection and try again.";

/**
 * Adds the model's limits to the ones already in the form, using the same checks as adding by hand
 * (AI-3). A limit already in the form, or one whose end isn't after its start, is skipped and counted.
 */
export function toTimeLimits(parsed: ParsedLimit[], existing: TimeLimit[]): { limits: TimeLimit[]; added: number; skipped: number } {
  let limits = existing;
  let added = 0;
  let skipped = 0;
  for (const p of parsed) {
    const start = fromTimeInput(p.start);
    const end = fromTimeInput(p.end);
    const result = start && end ? addLimit(limits, makeLimit(p.kind, p.days, start, end)) : null;
    if (result && "limits" in result) {
      limits = result.limits;
      added++;
    } else {
      skipped++;
    }
  }
  return { limits, added, skipped };
}
