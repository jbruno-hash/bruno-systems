// The one Supabase connection the app uses, created the first time it's needed.
// The URL and publishable key come from app/.env.local (never committed). Both are safe in the
// browser: row level security (architecture/policies.sql) decides what each signed-in user can see.
// The secret key skips row level security, so it must never be used here. This file refuses it.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Next.js only puts a variable into browser code when it starts with NEXT_PUBLIC_ and is written
// out in full like this (not looked up by a name stored in a variable).
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** True when the key is a secret (or legacy service_role) key. Never says what the key is. */
export function looksLikeSecretKey(key: string): boolean {
  if (key.startsWith("sb_secret_")) return true;
  // Legacy keys are JWTs: three dot-separated parts, the middle one holds the role.
  const parts = key.split(".");
  if (parts.length !== 3) return false;
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload?.role === "service_role";
  } catch {
    return false;
  }
}

/** What's wrong with the settings in .env.local, or null when they're fine. Never shows a key's value. */
export function configProblem(url = SUPABASE_URL, key = PUBLISHABLE_KEY): string | null {
  if (!url || !key) {
    return "Supabase isn't set up yet: add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to app/.env.local, then restart npm run dev.";
  }
  if (looksLikeSecretKey(key)) {
    return "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is a secret key. Use the publishable key instead, and keep the secret key out of the app.";
  }
  return null;
}

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (client) return client;
  const problem = configProblem();
  if (problem || !SUPABASE_URL || !PUBLISHABLE_KEY) throw new Error(problem ?? "Supabase isn't set up.");
  client = createClient(SUPABASE_URL, PUBLISHABLE_KEY);
  return client;
}
