"use client";
// Temporary test page for Task 7: shows the saved data and lets you change it,
// so you can see it survive a refresh before the setup wizard exists.
import Link from "next/link";
import { resetData, updateData, useAppData } from "@/state/store";

function fillSampleStudent() {
  updateData({
    profile: {
      year: "Junior",
      graduationTerm: "Spring 2028",
      major: "Business Administration",
      concentrations: ["Finance", "Business Analytics"],
      minors: [],
    },
    limits: [
      {
        id: "sample-hard",
        kind: "hard",
        days: "MTWRF",
        startTime: "12:00 AM",
        endTime: "9:00 AM",
        label: "No classes before 9:00 AM",
      },
      {
        id: "sample-soft",
        kind: "soft",
        days: "MTWRF",
        startTime: "5:30 PM",
        endTime: "11:59 PM",
        label: "Prefer to finish by 5:30 PM",
      },
    ],
  });
}

function startOver() {
  if (window.confirm("Start over? This clears everything you've entered.")) resetData();
}

export default function SavedDataPage() {
  const data = useAppData();
  const button = "rounded-lg border border-neutral-300 px-4 py-2 font-semibold hover:bg-neutral-100";

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <Link href="/" className="text-sm text-blue-700 underline">
        ← Home
      </Link>
      <h1 className="mt-2 text-2xl font-bold">Saved data (for testing)</h1>
      <p className="mt-1 text-neutral-600">
        This is what the app keeps in your browser&apos;s localStorage. Change it, then refresh the page.
      </p>

      <div className="mt-4 flex flex-wrap gap-3">
        <button className={button} onClick={fillSampleStudent}>
          Fill in a sample student
        </button>
        <button className={button} onClick={() => updateData((d) => ({ wizardStep: (d.wizardStep % 5) + 1 }))}>
          Next wizard step ({data.wizardStep} of 5)
        </button>
        <button className={`${button} text-red-700`} onClick={startOver}>
          Start over
        </button>
      </div>

      <pre className="mt-6 overflow-x-auto rounded-lg bg-neutral-100 p-4 text-sm text-neutral-900">
        {JSON.stringify(data, null, 2)}
      </pre>
    </main>
  );
}
