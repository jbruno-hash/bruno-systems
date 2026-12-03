// @vitest-environment node
// Runs like the server does. fetch is replaced with a fake, so the real holiday API is never called.
import { afterEach, describe, expect, test, vi } from "vitest";
import { HOLIDAY_FAILURE_MESSAGES } from "@/lib/holidays";
import { GET } from "./route";

const request = (query = "?year=2027") => new Request(`http://localhost/api/holidays${query}`);

/** Makes the next call to fetch do this. */
function fakeFetch(impl: (url: string, init?: RequestInit) => Promise<Response>) {
  const fn = vi.fn(impl);
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

const nagerReply = [
  { date: "2027-01-18", localName: "Martin Luther King, Jr. Day", name: "Martin Luther King, Jr. Day", countryCode: "US", fixed: false, global: true, counties: null, launchYear: null, types: ["Public"] },
  { date: "2027-02-15", localName: "Presidents Day", name: "Washington's Birthday", countryCode: "US", fixed: false, global: true, counties: null, launchYear: null, types: ["Public"] },
];

describe("GET /api/holidays", () => {
  test("asks the holiday API for the year, with a timeout, and returns only date and name", async () => {
    const fetch = fakeFetch(async () => Response.json(nagerReply));
    const response = await GET(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      holidays: [
        { date: "2027-01-18", name: "Martin Luther King, Jr. Day" },
        { date: "2027-02-15", name: "Washington's Birthday" },
      ],
    });
    expect(fetch.mock.calls[0][0]).toBe("https://date.nager.at/api/v3/PublicHolidays/2027/US");
    expect(fetch.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
  });

  test("a missing or badly written year is refused before calling the API", async () => {
    const fetch = fakeFetch(async () => Response.json(nagerReply));
    expect((await GET(request(""))).status).toBe(400);
    expect((await GET(request("?year=next"))).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  test("API down (can't connect): 502 with the 'down' message", async () => {
    fakeFetch(async () => {
      throw new TypeError("fetch failed");
    });
    const response = await GET(request());
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: HOLIDAY_FAILURE_MESSAGES.down, kind: "down" });
  });

  test("API down (server error): 502 with the 'down' message", async () => {
    fakeFetch(async () => new Response("Service Unavailable", { status: 503 }));
    expect(await (await GET(request())).json()).toMatchObject({ kind: "down" });
  });

  test("API slow (no answer in 5 seconds): 504 with the 'slow' message", async () => {
    fakeFetch(async () => {
      throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
    });
    const response = await GET(request());
    expect(response.status).toBe(504);
    expect(await response.json()).toEqual({ error: HOLIDAY_FAILURE_MESSAGES.slow, kind: "slow" });
  });

  test("the timeout really is 5 seconds", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    fakeFetch(async () => Response.json(nagerReply));
    await GET(request());
    expect(timeout).toHaveBeenCalledWith(5000);
    timeout.mockRestore();
  });

  test("unexpected reply (not JSON): 502 with the 'unexpected' message", async () => {
    fakeFetch(async () => new Response("<html>Oops</html>", { status: 200, headers: { "Content-Type": "text/html" } }));
    const response = await GET(request());
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: HOLIDAY_FAILURE_MESSAGES.unexpected, kind: "unexpected" });
  });

  test("unexpected reply (JSON, but not holidays): 502 with the 'unexpected' message", async () => {
    fakeFetch(async () => Response.json([{ countryCode: "US", name: "United States" }]));
    expect(await (await GET(request())).json()).toMatchObject({ kind: "unexpected" });
  });

  test("unexpected reply (404): 502 with the 'unexpected' message", async () => {
    fakeFetch(async () => new Response("Not Found", { status: 404 }));
    expect(await (await GET(request())).json()).toMatchObject({ kind: "unexpected" });
  });
});
