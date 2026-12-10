// @vitest-environment node
// Runs like the server does. The Anthropic SDK's messages.parse is replaced with a fake,
// so the real AI service is never called and these tests cost nothing.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import Anthropic from "@anthropic-ai/sdk";
import { AI_FAILURE_MESSAGES } from "@/lib/aiLimits";
import { PARSE_LIMITS_SYSTEM_PROMPT } from "../../../../prompts/parse-limits";

const fake = vi.hoisted(() => ({ parse: vi.fn(), options: [] as unknown[] }));

vi.mock("@anthropic-ai/sdk", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@anthropic-ai/sdk")>();
  class FakeAnthropic extends actual.default {
    constructor(options: ConstructorParameters<typeof actual.default>[0]) {
      super(options);
      fake.options.push(options);
      (this as unknown as { messages: unknown }).messages = { parse: fake.parse };
    }
  }
  return { ...actual, default: FakeAnthropic };
});

// Imported after the mock so the route gets the fake SDK.
const { POST } = await import("./route");

const request = (body: unknown) =>
  new Request("http://localhost/api/parse-limits", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });

const goodOutput = {
  limits: [
    { kind: "hard", days: "MTWRF", start: "00:00", end: "10:00" },
    { kind: "soft", days: "F", start: "15:00", end: "23:59" },
  ],
  notUnderstood: [],
};

/** What messages.parse resolves to when the model answers normally. */
const reply = (parsed_output: unknown, stop_reason = "end_turn") => ({ stop_reason, parsed_output, content: [] });

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  vi.stubEnv("ANTHROPIC_MODEL", "test-model");
  fake.parse.mockReset();
  fake.options.length = 0;
});

afterEach(() => {
  vi.unstubAllEnvs();
});

async function expectFailure(response: Response, kind: keyof typeof AI_FAILURE_MESSAGES, status: number) {
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({ error: AI_FAILURE_MESSAGES[kind], kind });
}

describe("POST /api/parse-limits", () => {
  test("sends the text with the prompt file, the model from the environment, and a JSON schema; returns the limits", async () => {
    fake.parse.mockResolvedValue(reply(goodOutput));
    const response = await POST(request({ text: "no classes before 10, done by 3 on Fridays if I can" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(goodOutput);

    const params = fake.parse.mock.calls[0][0];
    expect(params.model).toBe("test-model");
    expect(params.system).toBe(PARSE_LIMITS_SYSTEM_PROMPT);
    expect(params.messages).toEqual([{ role: "user", content: "no classes before 10, done by 3 on Fridays if I can" }]);
    expect(params.output_config.format.type).toBe("json_schema");
    expect(fake.options[0]).toMatchObject({ apiKey: "test-key", timeout: 30_000 });
  });

  test("off-topic text: 200 with no limits (the browser shows the 'nothing found' message)", async () => {
    fake.parse.mockResolvedValue(reply({ limits: [], notUnderstood: [] }));
    const response = await POST(request({ text: "what's the weather" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ limits: [], notUnderstood: [] });
  });

  test("empty, missing, too long, or non-JSON text is refused before calling the AI", async () => {
    await expectFailure(await POST(request({ text: "   " })), "bad-request", 400);
    await expectFailure(await POST(request({})), "bad-request", 400);
    await expectFailure(await POST(request({ text: "x".repeat(501) })), "bad-request", 400);
    await expectFailure(await POST(request("not json")), "bad-request", 400);
    expect(fake.parse).not.toHaveBeenCalled();
  });

  test("no API key: 503 'not set up', and the AI is not called", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    await expectFailure(await POST(request({ text: "no 8ams" })), "not-configured", 503);
    expect(fake.parse).not.toHaveBeenCalled();
  });

  test("no model: 503 'not set up'", async () => {
    vi.stubEnv("ANTHROPIC_MODEL", "");
    await expectFailure(await POST(request({ text: "no 8ams" })), "not-configured", 503);
  });

  test("wrong API key: 503 'not set up'", async () => {
    fake.parse.mockRejectedValue(new Anthropic.AuthenticationError(401, undefined, "invalid x-api-key", new Headers()));
    await expectFailure(await POST(request({ text: "no 8ams" })), "not-configured", 503);
  });

  test("AI service can't be reached: 502 'couldn't be reached'", async () => {
    fake.parse.mockRejectedValue(new Anthropic.APIConnectionError({ message: "Connection error." }));
    await expectFailure(await POST(request({ text: "no 8ams" })), "api", 502);
  });

  test("AI service timed out: 502 'couldn't be reached'", async () => {
    fake.parse.mockRejectedValue(new Anthropic.APIConnectionTimeoutError());
    await expectFailure(await POST(request({ text: "no 8ams" })), "api", 502);
  });

  test("AI service busy (rate limit): 502 'couldn't be reached'", async () => {
    fake.parse.mockRejectedValue(new Anthropic.RateLimitError(429, undefined, "rate limited", new Headers()));
    await expectFailure(await POST(request({ text: "no 8ams" })), "api", 502);
  });

  test("answer the SDK couldn't parse against the schema: 502 'couldn't use'", async () => {
    fake.parse.mockRejectedValue(new Anthropic.AnthropicError("Failed to parse structured output"));
    await expectFailure(await POST(request({ text: "no 8ams" })), "bad-output", 502);
  });

  test("answer that fails the Zod check (bad time, bad days, missing field): 502 'couldn't use'", async () => {
    for (const bad of [
      { limits: [{ kind: "hard", days: "MTWRF", start: "25:00", end: "10:00" }], notUnderstood: [] },
      { limits: [{ kind: "hard", days: "Mon", start: "08:00", end: "10:00" }], notUnderstood: [] },
      { limits: [{ kind: "never", days: "M", start: "08:00", end: "10:00" }], notUnderstood: [] },
      { limits: [] },
      null,
    ]) {
      fake.parse.mockResolvedValueOnce(reply(bad));
      await expectFailure(await POST(request({ text: "no 8ams" })), "bad-output", 502);
    }
  });

  test("refused or cut-off answer: 502 'couldn't use', even if it parsed", async () => {
    fake.parse.mockResolvedValueOnce(reply(goodOutput, "refusal"));
    await expectFailure(await POST(request({ text: "no 8ams" })), "bad-output", 502);
    fake.parse.mockResolvedValueOnce(reply(goodOutput, "max_tokens"));
    await expectFailure(await POST(request({ text: "no 8ams" })), "bad-output", 502);
  });
});
