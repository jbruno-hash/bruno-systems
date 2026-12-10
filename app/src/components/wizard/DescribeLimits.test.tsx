// The browser side of the AI helper. fetch is replaced with a fake, so no server or AI is needed.
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { AI_FAILURE_MESSAGES, AI_SERVER_UNREACHABLE_MESSAGE, NOTHING_FOUND_MESSAGE } from "@/lib/aiLimits";
import type { TimeLimit } from "@/lib/types";
import LimitsStep from "./LimitsStep";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** The real limits form, with its state kept here like the setup page does. */
function Form() {
  const [limits, setLimits] = useState<TimeLimit[]>([]);
  return <LimitsStep limits={limits} onChange={setLimits} />;
}

function fakeFetch(impl: (url: string, init?: RequestInit) => Promise<Response>) {
  const fn = vi.fn(impl);
  vi.stubGlobal("fetch", fn);
  return fn;
}

function describeAndSubmit(text: string) {
  fireEvent.change(screen.getByLabelText("Describe your times in your own words"), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Fill in for me" }));
}

const never = () => screen.getByRole("region", { name: "Never" });
const prefer = () => screen.getByRole("region", { name: "Prefer" });

describe("DescribeLimits (specs/ai-feature.md)", () => {
  test("AI-1, AI-2: fills in Never and Prefer from the server's answer", async () => {
    const fetch = fakeFetch(async () =>
      Response.json({
        limits: [
          { kind: "hard", days: "MTWRF", start: "00:00", end: "10:00" },
          { kind: "soft", days: "F", start: "15:00", end: "23:59" },
        ],
        notUnderstood: [],
      }),
    );
    render(<Form />);
    describeAndSubmit("no classes before 10, rather be done by 3 on Fridays");

    await screen.findByText("Added 2 limits. Check them below before you build.");
    expect(never().textContent).toContain("No classes before 10:00 AM");
    expect(prefer().textContent).toContain("Prefer to finish by 3:00 PM on Fri");
    expect(fetch.mock.calls[0][0]).toBe("/api/parse-limits");
    expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).toEqual({ text: "no classes before 10, rather be done by 3 on Fridays" });
  });

  test("AI-3: filled-in limits can be removed like hand-added ones, and repeats are skipped", async () => {
    fakeFetch(async () => Response.json({ limits: [{ kind: "hard", days: "MTWRF", start: "00:00", end: "10:00" }], notUnderstood: [] }));
    render(<Form />);
    describeAndSubmit("no classes before 10");
    await screen.findByText("Added 1 limit. Check them below before you build.");

    describeAndSubmit("no classes before 10");
    await screen.findByText("Nothing new to add: those limits are already in the form.");
    expect(never().querySelectorAll("li")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Remove No classes before 10:00 AM" }));
    expect(never().textContent).toContain("None yet");
  });

  test("AI-4: shows a loading state while the call runs", async () => {
    let answer: (r: Response) => void = () => {};
    fakeFetch(() => new Promise<Response>((resolve) => (answer = resolve)));
    render(<Form />);
    describeAndSubmit("no 8ams");

    const button = screen.getByRole("button", { name: "Reading your preferences…" }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);

    answer(Response.json({ limits: [{ kind: "hard", days: "MTWRF", start: "00:00", end: "09:00" }], notUnderstood: [] }));
    await screen.findByRole("button", { name: "Fill in for me" });
  });

  test("AI-5: off-topic text adds nothing and says so", async () => {
    fakeFetch(async () => Response.json({ limits: [], notUnderstood: [] }));
    render(<Form />);
    describeAndSubmit("what's the weather");
    expect((await screen.findByRole("alert")).textContent).toContain(NOTHING_FOUND_MESSAGE);
    expect(never().textContent).toContain("None yet");
  });

  test("parts the AI couldn't use are listed", async () => {
    fakeFetch(async () =>
      Response.json({ limits: [{ kind: "hard", days: "MTWRF", start: "00:00", end: "09:00" }], notUnderstood: ["only on odd weeks"] }),
    );
    render(<Form />);
    describeAndSubmit("no 8ams, only on odd weeks");
    expect((await screen.findByRole("status")).textContent).toContain('Not understood: "only on odd weeks"');
  });

  test.each([
    ["not set up", "not-configured", 503],
    ["API failed", "api", 502],
    ["output didn't match the schema", "bad-output", 502],
  ] as const)("AI-6: %s shows the server's message and the form still works by hand", async (_name, kind, status) => {
    fakeFetch(async () => Response.json({ error: AI_FAILURE_MESSAGES[kind], kind }, { status }));
    render(<Form />);
    describeAndSubmit("no 8ams");
    expect((await screen.findByRole("alert")).textContent).toContain(AI_FAILURE_MESSAGES[kind]);

    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() => expect(never().textContent).toContain("No classes 12:00 PM–1:00 PM"));
  });

  test("the app's server can't be reached", async () => {
    fakeFetch(async () => {
      throw new TypeError("Failed to fetch");
    });
    render(<Form />);
    describeAndSubmit("no 8ams");
    expect((await screen.findByRole("alert")).textContent).toContain(AI_SERVER_UNREACHABLE_MESSAGE);
  });

  test("the button is off until something is typed", () => {
    render(<Form />);
    expect((screen.getByRole("button", { name: "Fill in for me" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
