// ============================================================================
// EXTERNAL API URL: the Nager.Date public holiday API. {year} is filled in per request.
// To test failures, change this temporarily, then change it back:
//   down:       "https://no-such-host.invalid/{year}"
//   slow:       "https://httpbin.org/delay/10?year={year}"          (answers after 10 seconds)
//   unexpected: "https://date.nager.at/api/v3/AvailableCountries?y={year}" (a list, but not of holidays)
const HOLIDAY_API_URL = "https://date.nager.at/api/v3/PublicHolidays/{year}/US";
// ============================================================================

// GET /api/holidays?year=2027 -> { holidays: [{ date, name }, ...] }
// On failure: { error: "<message for the student>", kind: "down" | "slow" | "unexpected" }
// with status 502 (down or unexpected) or 504 (slow). This runs on the server, so the browser
// only ever talks to this app, never to the holiday API directly.
import {
  HOLIDAY_FAILURE_MESSAGES,
  HOLIDAY_TIMEOUT_MS,
  type HolidayFailure,
  classifyFetchError,
  parseHolidays,
} from "@/lib/holidays";

function fail(kind: HolidayFailure): Response {
  return Response.json({ error: HOLIDAY_FAILURE_MESSAGES[kind], kind }, { status: kind === "slow" ? 504 : 502 });
}

export async function GET(request: Request): Promise<Response> {
  const year = new URL(request.url).searchParams.get("year");
  if (!year || !/^\d{4}$/.test(year)) {
    return Response.json({ error: "Ask for a 4-digit year, e.g. /api/holidays?year=2027.", kind: "bad-request" }, { status: 400 });
  }

  // The timeout covers both connecting and reading the reply.
  const signal = AbortSignal.timeout(HOLIDAY_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(HOLIDAY_API_URL.replace("{year}", year), { signal, headers: { Accept: "application/json" } });
  } catch (error) {
    return fail(classifyFetchError(error)); // timed out, or couldn't connect at all
  }

  if (response.status >= 500) return fail("down"); // the service answered, but with a server error
  if (!response.ok) return fail("unexpected"); // e.g. 404: the address doesn't serve holidays

  let json: unknown;
  try {
    json = await response.json();
  } catch (error) {
    return fail(classifyFetchError(error) === "slow" ? "slow" : "unexpected"); // timed out mid-reply, or not JSON
  }

  const holidays = parseHolidays(json);
  if (!holidays) return fail("unexpected");
  return Response.json({ holidays });
}
