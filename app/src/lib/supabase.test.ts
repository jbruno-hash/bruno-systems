import { describe, expect, test } from "vitest";
import { configProblem, looksLikeSecretKey } from "./supabase";

// Made-up keys for testing; none of these are real.
const jwtWithRole = (role: string) => `header.${btoa(JSON.stringify({ role })).replace(/=+$/, "")}.signature`;

describe("Supabase settings", () => {
  test("secret keys are recognized, so the app refuses them", () => {
    expect(looksLikeSecretKey("sb_secret_madeup123")).toBe(true);
    expect(looksLikeSecretKey(jwtWithRole("service_role"))).toBe(true);
  });

  test("publishable and legacy anon keys are allowed", () => {
    expect(looksLikeSecretKey("sb_publishable_madeup123")).toBe(false);
    expect(looksLikeSecretKey(jwtWithRole("anon"))).toBe(false);
    expect(looksLikeSecretKey("not.a-jwt.at all")).toBe(false);
  });

  test("missing settings explain what to add to .env.local", () => {
    expect(configProblem(undefined, undefined)).toContain("app/.env.local");
    expect(configProblem("https://example.supabase.co", "")).toContain("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  });

  test("a secret key in the publishable slot is refused without showing it", () => {
    const problem = configProblem("https://example.supabase.co", "sb_secret_madeup123");
    expect(problem).toContain("secret key");
    expect(problem).not.toContain("madeup123");
  });

  test("good settings have no problem", () => {
    expect(configProblem("https://example.supabase.co", "sb_publishable_madeup123")).toBeNull();
  });
});
