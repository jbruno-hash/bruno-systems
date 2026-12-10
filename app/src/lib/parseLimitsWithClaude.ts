// The one place the "Describe your times" helper calls Claude (specs/ai-feature.md).
// Used by the server route (src/app/api/parse-limits/route.ts) and by the eval
// (scripts/run-eval.ts), so both always send the same prompt, model settings and schema.
// Server only: it needs the API key.
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { PARSE_LIMITS_SYSTEM_PROMPT } from "../../prompts/parse-limits";
import { type AiFailure, type ParsedLimits, ParsedLimitsSchema } from "./aiLimits";

/** Give up on the AI service after this long. */
export const AI_TIMEOUT_MS = 30_000;

export type ParseResult = { ok: true; data: ParsedLimits } | { ok: false; kind: Exclude<AiFailure, "bad-request"> };

/** Sends the student's text to Claude and checks the answer. Never throws. */
export async function parseLimitsWithClaude(text: string, apiKey: string, model: string): Promise<ParseResult> {
  const client = new Anthropic({ apiKey, timeout: AI_TIMEOUT_MS, maxRetries: 1 });

  let message;
  try {
    message = await client.messages.parse({
      model,
      max_tokens: 2000,
      system: PARSE_LIMITS_SYSTEM_PROMPT,
      messages: [{ role: "user", content: text }],
      // Structured outputs: the answer must be JSON matching this schema. "low" effort is enough for this
      // simple extraction and keeps it quick and cheap.
      output_config: { format: zodOutputFormat(ParsedLimitsSchema), effort: "low" },
    });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) return { ok: false, kind: "not-configured" }; // the key is wrong
    if (error instanceof Anthropic.APIError) return { ok: false, kind: "api" }; // rate limit, overloaded, can't connect, timed out, ...
    if (error instanceof Anthropic.AnthropicError) return { ok: false, kind: "bad-output" }; // the answer didn't match the schema
    return { ok: false, kind: "api" };
  }

  // A refusal or a cut-off answer can't be trusted, even if part of it parses.
  if (message.stop_reason === "refusal" || message.stop_reason === "max_tokens") return { ok: false, kind: "bad-output" };

  // Check with Zod again before using it, so nothing unchecked reaches the form.
  const checked = ParsedLimitsSchema.safeParse(message.parsed_output);
  return checked.success ? { ok: true, data: checked.data } : { ok: false, kind: "bad-output" };
}
