"use client";
// Email and password sign-in (FR-13). Students without an account can create one here.
import { type FormEvent, useState } from "react";
import { getSupabase } from "@/lib/supabase";

type Mode = "signIn" | "signUp";

export default function SignInForm() {
  const [mode, setMode] = useState<Mode>("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "info"; text: string } | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const auth = getSupabase().auth;
      if (mode === "signIn") {
        const { error } = await auth.signInWithPassword({ email, password });
        if (error) setMessage({ kind: "error", text: error.message });
        // On success, AuthGate sees the new session and opens the app.
      } else {
        const { data, error } = await auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
        if (error) setMessage({ kind: "error", text: error.message });
        else if (!data.session) {
          setMessage({ kind: "info", text: "Check your email for a link to confirm your account, then sign in here." });
          setMode("signIn");
        }
      }
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof Error ? error.message : "Something went wrong." });
    }
    setBusy(false);
  }

  const switchMode = (next: Mode) => {
    setMode(next);
    setMessage(null);
  };

  return (
    <main className="mx-auto w-full max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold">{mode === "signIn" ? "Sign in" : "Create an account"}</h1>
      <p className="mt-1 text-sm text-muted">Your schedule is saved to your account, so it&apos;s there on any device.</p>

      <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-line bg-surface px-3 py-2 font-normal"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Password
          <input
            type="password"
            required
            minLength={6}
            autoComplete={mode === "signIn" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-lg border border-line bg-surface px-3 py-2 font-normal"
          />
          {mode === "signUp" && <span className="font-normal text-muted">At least 6 characters.</span>}
        </label>

        {message && (
          <p
            role={message.kind === "error" ? "alert" : "status"}
            className={`rounded-lg px-3 py-2 text-sm ${message.kind === "error" ? "bg-bad-soft text-bad" : "bg-accent-soft text-accent"}`}
          >
            {message.text}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="rounded-lg border border-accent bg-accent px-4 py-2 font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {busy ? "One moment…" : mode === "signIn" ? "Sign in" : "Create account"}
        </button>
      </form>

      <p className="mt-4 text-sm text-muted">
        {mode === "signIn" ? "New here? " : "Already have an account? "}
        <button type="button" onClick={() => switchMode(mode === "signIn" ? "signUp" : "signIn")} className="font-semibold text-accent hover:underline">
          {mode === "signIn" ? "Create an account" : "Sign in"}
        </button>
      </p>
    </main>
  );
}
