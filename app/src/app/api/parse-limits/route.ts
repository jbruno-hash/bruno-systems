// POST /api/parse-limits  { text: "no classes before 10" }
//   -> { limits: [{ kind, days, start, end }, ...], notUnderstood: [...] }
// On failure: { error: "<message for the student>", kind: "not-configured" | "api" | "bad-output" | "bad-request" }
// This runs on the server, so the API key never reaches the browser (specs/ai-feature.md, AI-7).
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { AI_FAILURE_MESSAGES, type AiFailure, MAX_DESCRIPTION_LENGTH, ParsedLimitsSchema } from "@/lib/aiLimits";
import { PARSE_LIMITS_SYSTEM_PROMPT } from "../../../../prompts/parse-limits";

/** Give up on the AI service after this long. */
export const AI_TIMEOUT_MS = 30_000;

const STATUS: Record<AiFailure, number> = { "not-configured": 503, api: 502, "bad-output": 502, "bad-request": 400 };

function fail(kind: AiFailure): Response {
  return Response.json({ error: AI_FAILURE_MESSAGES[kind], kind }, { status: STATUS[kind] });
}

export async function POST(request: Request): Promise<Response> {
  let text: unknown;
  try {
    text = ((await request.json()) as { text?: unknown })?.text;
  } catch {
    return fail("bad-request");
  }
  if (typeof text !== "string" || text.trim() === "" || text.length > MAX_DESCRIPTION_LENGTH) return fail("bad-request");

  const apiKey = process.env.ANTHROPIC_API_KEY;
  const model = process.env.ANTHROPIC_MODEL;
  if (!apiKey || !model) return fail("not-configured");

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
    if (error instanceof Anthropic.AuthenticationError) return fail("not-configured"); // the key is wrong
    if (error instanceof Anthropic.APIError) return fail("api"); // rate limit, overloaded, can't connect, timed out, ...
    if (error instanceof Anthropic.AnthropicError) return fail("bad-output"); // the answer didn't match the schema
    return fail("api");
  }

  // A refusal or a cut-off answer can't be trusted, even if part of it parses.
  if (message.stop_reason === "refusal" || message.stop_reason === "max_tokens") return fail("bad-output");

  // Check with Zod again before using it, so nothing unchecked reaches the form.
  const checked = ParsedLimitsSchema.safeParse(message.parsed_output);
  if (!checked.success) return fail("bad-output");

  return Response.json(checked.data);
}
