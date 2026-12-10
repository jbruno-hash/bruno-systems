# AI feature: describe your times in your own words

## Goal

As a student, I want to type my time preferences in my own words so the Never/Prefer limits
form is filled in for me, and I only have to check it.

The AI only **pre-fills** the existing limits form (setup step 5 and the Preferences pop-up).
The student always reviews and edits the result before building schedules. Nothing the model
returns is used without the student seeing it in the form.

## Input

Free text from the student, 1 to 500 characters. Example:
"No classes before 10, and I'd rather be done by 3 on Fridays."

## Output

Structured data that matches this schema (checked with Zod on the server before it is used):

| Field | Type | Meaning |
|---|---|---|
| `limits` | list | One entry per time preference found |
| `limits[].kind` | `"hard"` or `"soft"` | `hard` = Never, `soft` = Prefer |
| `limits[].days` | letters from `MTWRF`, in that order | `R` is Thursday. All weekdays = `MTWRF` |
| `limits[].start` | `"HH:MM"`, 24-hour | Start of the blocked or preferred-free time |
| `limits[].end` | `"HH:MM"`, 24-hour | End of the blocked or preferred-free time |
| `notUnderstood` | list of text | Parts of the input that could not be turned into a limit |

## Rules for turning words into limits

- "Never", "no", "can't", "don't want" → **Never** (hard).
- "Prefer", "rather", "ideally", "if possible" → **Prefer** (soft).
- "Before X" → the block from `00:00` to X. "After X" or "done by X" → the block from X to `23:59`.
  This is the same convention the app already uses in `app/src/lib/limits.ts`.
- No days named → all weekdays (`MTWRF`).
- Text with no class-time preferences → an empty `limits` list.

## Acceptance criteria

- **AI-1** Typing "no classes before 10am" and pressing *Fill in for me* adds
  "No classes before 10:00 AM" under Never.
- **AI-2** Soft wording ("I'd rather be done by 3 on Fridays") is added under Prefer, on Fri only.
- **AI-3** Limits filled in by the AI behave like hand-added ones: each can be removed with ×,
  and a limit that is already in the form is not added twice.
- **AI-4** While the call runs, the button reads "Reading your preferences…" and is disabled.
- **AI-5** Off-topic text (e.g. "what's the weather") adds nothing and shows:
  "I couldn't find any class-time preferences in that. Try something like 'no classes before 9'."
- **AI-6** Each failure shows its own clear message, and the form keeps working by hand:
  - No API key (or no model) on the server: "The AI helper isn't set up yet. You can still add limits by hand below."
  - The AI service fails or can't be reached: "The AI helper couldn't be reached just now. Try again in a minute, or add limits by hand below."
  - The answer doesn't match the schema: "The AI helper sent back something the app couldn't use. Try rewording, or add limits by hand below."
- **AI-7** The API key never reaches the browser. The model is called only from the server
  route `POST /api/parse-limits`.

## Technical notes

- Server route: `app/src/app/api/parse-limits/route.ts`.
- Prompt: `app/prompts/parse-limits.ts`. It is versioned like code (`PARSE_LIMITS_PROMPT_VERSION`).
- Settings: `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL`, read from the environment
  (`app/.env.local` locally, Vercel project settings when deployed).

## Cost estimate

Measured on 2026-12-09 with `npm run eval` (12 calls, model `claude-haiku-5-5`, prompt v2). The
token counts are the ones the API reported for billing. They include the prompt, the schema, and
any thinking. Full per-row numbers are in `specs/ai-eval-results.md`.

| | Input tokens | Output tokens |
|---|---|---|
| Average per call | 1,297 | 54 |
| Largest in the eval | 1,315 (row 11) | 86 (row 7) |

Price: Claude Haiku 5.5 is $0.10 per million input tokens and $0.50 per million output tokens
(published price for prompts up to 100,000 tokens, checked 2026-12-09 at
https://platform.claude.com/docs/en/about-claude/pricing).

| | Cost |
|---|---|
| Per call (average) | 1,297 × $0.10/M + 54 × $0.50/M ≈ **$0.00016** |
| Per day (20 calls) | ≈ $0.0031 |
| Per month (20 calls a day × 30 days = 600 calls) | ≈ **$0.09** |
| Per month, if every call were as large as the largest in the eval | ≈ $0.10 |

The AI feature is extremely cheap but it does not add a ton of value to the app itself so overall as a student I would not pay for this

Almost all of the cost is the input. The system prompt is about 1,300 tokens and is sent on every
call, while the answers are short. A longer prompt (a future v3) raises the cost about in
proportion to its length. The estimate is for one user and does not include failed calls that are
retried (the client retries at most once).

Eval row 10 ("No night classes") is a real input from a student I interviewed.
