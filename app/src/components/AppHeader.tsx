"use client";
// The bar across the top of every page (from Mockup 1).
import Link from "next/link";
import { CURRENT_TERM, NEXT_TERM } from "@/lib/terms";
import { resetData } from "@/state/store";

function startOver() {
  if (window.confirm("Start over? This clears everything you've entered.")) resetData();
}

export default function AppHeader() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-line bg-surface px-6 py-3">
      <Link href="/" className="text-lg font-bold">
        My Schedule
      </Link>
      <div className="flex items-center gap-4 text-sm text-muted">
        <span>
          Current term: {CURRENT_TERM} · Planning {NEXT_TERM}
        </span>
        <button onClick={startOver} className="rounded-md px-2 py-1 font-semibold text-bad hover:bg-bad-soft">
          Start over
        </button>
      </div>
    </header>
  );
}
