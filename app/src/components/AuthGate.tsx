"use client";
// Shows the sign-in form until a student is signed in, then loads their data from Supabase
// and shows the page. Every page sits inside this (app/layout.tsx).
import { type ReactNode, useEffect, useState } from "react";
import { configProblem, getSupabase } from "@/lib/supabase";
import { dismissError, loadForUser, signedOut, useStoreStatus } from "@/state/store";
import SignInForm from "./SignInForm";

type SignedIn = { id: string; email: string | null };

function Message({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-3xl px-4 py-16 text-muted">{children}</main>;
}

export default function AuthGate({ children }: { children: ReactNode }) {
  const problem = configProblem();
  // "checking" until Supabase reports whether someone is signed in (it remembers the session in this browser).
  const [user, setUser] = useState<SignedIn | null | "checking">("checking");
  const status = useStoreStatus();

  useEffect(() => {
    if (problem) return;
    // Fires right away with the current session, then on every sign-in and sign-out.
    const { data } = getSupabase().auth.onAuthStateChange((_event, session) => {
      setUser(session ? { id: session.user.id, email: session.user.email ?? null } : null);
    });
    return () => data.subscription.unsubscribe();
  }, [problem]);

  const userId = user && user !== "checking" ? user.id : null;
  const email = user && user !== "checking" ? user.email : null;
  const signedOutNow = user === null;

  useEffect(() => {
    if (userId) loadForUser(userId, email);
    else if (signedOutNow) signedOut();
    // Reload only when a different student signs in, not when their session token refreshes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, signedOutNow]);

  if (problem) {
    return (
      <Message>
        <p role="alert" className="rounded-lg bg-bad-soft px-3 py-2 text-bad">
          {problem}
        </p>
      </Message>
    );
  }
  if (user === "checking") return <Message>Checking sign-in…</Message>;
  if (user === null) return <SignInForm />;

  if (status.load === "error") {
    return (
      <Message>
        <p role="alert" className="rounded-lg bg-bad-soft px-3 py-2 text-bad">
          Couldn&apos;t load your schedule. {status.error}
        </p>
        <button onClick={() => loadForUser(user.id, user.email)} className="mt-4 rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90">
          Try again
        </button>
      </Message>
    );
  }
  if (status.load !== "ready") return <Message>Loading your schedule…</Message>;

  return (
    <>
      {status.error && (
        <div role="alert" className="flex items-center justify-between gap-4 bg-bad-soft px-6 py-2 text-sm text-bad">
          <span>{status.error}</span>
          <button onClick={dismissError} className="font-semibold hover:underline">
            Dismiss
          </button>
        </div>
      )}
      {children}
    </>
  );
}
