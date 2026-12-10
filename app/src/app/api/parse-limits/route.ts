// POST /api/parse-limits  { text: "no classes before 10" }
//   -> { limits: [{ kind, days, start, end }, ...], notUnderstood: [...] }
// On failure: { error: "<message for the student>", kind: "not-configured" | "api" | "bad-output" | "bad-request" }
// This runs on the server, so the API key never reaches the browser (specs/ai-feature.md, AI-7).
// The Claude call itself is in src/lib/parseLimitsWithClaude.ts, shared with the eval script.
import { AI_FAILURE_MESSAGES, type AiFailure, MAX_DESCRIPTION_LENGTH } from "@/lib/aiLimits";
import { parseLimitsWithClaude } from "@/lib/parseLimitsWithClaude";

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

  const result = await parseLimitsWithClaude(text, apiKey, model);
  return result.ok ? Response.json(result.data) : fail(result.kind);
}
