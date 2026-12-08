"use client";
// The bar across the top of every page (from Mockup 1). Once a student is signed in it shows
// their email, "Start over", and "Sign out".
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { CURRENT_TERM, NEXT_TERM } from "@/lib/terms";
import { resetData, useStoreStatus, whenSaved } from "@/state/store";

function startOver() {
  if (window.confirm("Start over? This clears everything you've entered.")) resetData();
}

async function signOut() {
  await whenSaved(); // finish saving the last change first
  await getSupabase().auth.signOut(); // AuthGate then shows the sign-in form
}

export default function AppHeader() {
  const status = useStoreStatus();
  const signedIn = status.load === "ready";

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-line bg-surface px-6 py-3">
      <div>
        <Link href="/" className="text-lg font-bold">
          My Schedule
        </Link>
        <p className="text-sm text-muted">Plan your next term in minutes</p>
      </div>
      <div className="flex flex-wrap items-center gap-4 text-sm text-muted">
        <span>
          Current term: {CURRENT_TERM} · Planning {NEXT_TERM}
        </span>
        {signedIn && (
          <>
            {status.email && <span>{status.saving ? "Saving…" : status.email}</span>}
            <button onClick={startOver} className="rounded-md px-2 py-1 font-semibold text-bad hover:bg-bad-soft">
              Start over
            </button>
            <button onClick={signOut} className="rounded-md px-2 py-1 font-semibold text-accent hover:bg-accent-soft">
              Sign out
            </button>
          </>
        )}
      </div>
    </header>
  );
}
