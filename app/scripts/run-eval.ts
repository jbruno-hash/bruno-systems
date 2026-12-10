// Eval for the "Describe your times" AI helper (specs/ai-feature.md).
//   npm run eval        (from app/)
// Sends each input in specs/ai-eval.csv through the same Claude call the app's route uses
// (src/lib/parseLimitsWithClaude.ts: same prompt file, model, and schema), compares the result
// with the expected limit (Never vs Prefer, days, and times), prints pass/fail per row and a score,
// and appends the run to specs/ai-eval-results.md.
// Each row is one real API call billed to ANTHROPIC_API_KEY.
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PARSE_LIMITS_PROMPT_VERSION } from "../prompts/parse-limits";
import { parseLimitsWithClaude, type TokenUsage } from "../src/lib/parseLimitsWithClaude";
import { describeLimit, limitsMatch, parseExpectedList, readEvalRows } from "./evalHelpers";

const APP_DIR = path.resolve(__dirname, "..");
const REPO_DIR = path.resolve(APP_DIR, "..");
const CSV_PATH = path.join(REPO_DIR, "specs", "ai-eval.csv");
const RESULTS_PATH = path.join(REPO_DIR, "specs", "ai-eval-results.md");
const PROMPT_PATH = "app/prompts/parse-limits.ts";

interface RowResult {
  id: string;
  input: string;
  expected: string;
  got: string;
  pass: boolean;
  tokens?: TokenUsage;
}

/** The last commit that changed the prompt file, plus a note if it has changes not yet committed. */
function promptCommit(): string {
  const git = (...args: string[]) => execFileSync("git", args, { cwd: REPO_DIR, encoding: "utf8" }).trim();
  try {
    const hash = git("log", "-1", "--format=%h", "--", PROMPT_PATH) || "not committed yet";
    const dirty = git("status", "--porcelain", "--", PROMPT_PATH) !== "";
    return dirty ? `${hash} + uncommitted changes` : hash;
  } catch {
    return "unknown (git not available)";
  }
}

/** Today's date on this computer, YYYY-MM-DD. */
function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const cell = (text: string) => text.replace(/\|/g, "\\|").replace(/\s+/g, " ");

async function main() {
  // Read the key and model from app/.env.local, as the app does. Values already set in the environment win.
  const envFile = path.join(APP_DIR, ".env.local");
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const model = process.env.ANTHROPIC_MODEL;
  if (!apiKey || !model) {
    console.error("ANTHROPIC_API_KEY and ANTHROPIC_MODEL must be set (in app/.env.local or the environment).");
    process.exit(1);
  }

  const rows = readEvalRows(readFileSync(CSV_PATH, "utf8"));
  const commit = promptCommit();
  console.log(`Eval: ${rows.length} rows · model ${model} · prompt ${PARSE_LIMITS_PROMPT_VERSION} (commit ${commit})\n`);

  const results: RowResult[] = [];
  for (const row of rows) {
    const expected = parseExpectedList(row.expected);
    let got: string;
    let pass = false;
    let tokens: TokenUsage | undefined;

    if ("error" in expected) {
      got = `(can't grade: expected value ${expected.error})`;
    } else if (row.check && row.check.toLowerCase() !== "limits match") {
      got = `(can't grade: unknown check "${row.check}")`;
    } else {
      const result = await parseLimitsWithClaude(row.input, apiKey, model);
      tokens = result.usage;
      if (!result.ok) {
        got = `(error: ${result.kind})`;
      } else {
        got = result.data.limits.length ? result.data.limits.map(describeLimit).join("; ") : "(no limits)";
        pass = limitsMatch(result.data.limits, expected);
      }
    }

    const expectedText = "error" in expected ? row.expected : expected.length ? expected.map(describeLimit).join("; ") : "(no limits)";
    results.push({ id: row.id, input: row.input, expected: expectedText, got, pass, tokens });
    const tokenNote = tokens ? `  (${tokens.input_tokens} in / ${tokens.output_tokens} out)` : "";
    console.log(`${pass ? "PASS" : "FAIL"}  #${row.id}  "${row.input}"${tokenNote}`);
    if (!pass) console.log(`        expected: ${expectedText}\n        got:      ${got}`);
  }

  const passed = results.filter((r) => r.pass).length;
  const percent = rows.length ? Math.round((passed / rows.length) * 100) : 0;
  console.log(`\nScore: ${passed}/${rows.length} (${percent}%)`);

  const measured = results.filter((r) => r.tokens);
  const sum = (k: keyof TokenUsage) => measured.reduce((t, r) => t + (r.tokens?.[k] ?? 0), 0);
  const tokenSummary = measured.length
    ? `${sum("input_tokens")} input + ${sum("output_tokens")} output over ${measured.length} calls; average ${Math.round(sum("input_tokens") / measured.length)} input + ${Math.round(sum("output_tokens") / measured.length)} output per call`
    : "none recorded";
  console.log(`Tokens: ${tokenSummary}`);

  if (!existsSync(RESULTS_PATH)) {
    writeFileSync(
      RESULTS_PATH,
      "# AI eval results\n\nEach run of `npm run eval` (in `app/`) adds a section below. Inputs and expected values come from `specs/ai-eval.csv`.\n",
    );
  }
  appendFileSync(
    RESULTS_PATH,
    [
      "",
      `## ${today()}: ${passed}/${rows.length} (${percent}%)`,
      "",
      `- Prompt: \`${PROMPT_PATH}\` ${PARSE_LIMITS_PROMPT_VERSION}, commit \`${commit}\``,
      `- Model: \`${model}\``,
      `- Tokens: ${tokenSummary}`,
      "",
      "| # | Input | Expected | Got | Result | Tokens in / out |",
      "|---|---|---|---|---|---|",
      ...results.map(
        (r) =>
          `| ${r.id} | ${cell(r.input)} | ${cell(r.expected)} | ${cell(r.got)} | ${r.pass ? "PASS" : "FAIL"} | ${r.tokens ? `${r.tokens.input_tokens} / ${r.tokens.output_tokens}` : "–"} |`,
      ),
      "",
    ].join("\n"),
  );
  console.log(`Saved to specs/ai-eval-results.md`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
