"use client";
// Home: sends the student to setup, or to their schedules once setup is finished.
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAppData, useHydrated } from "@/state/store";

export default function Home() {
  const { setupDone } = useAppData();
  const hydrated = useHydrated();
  const router = useRouter();

  // Wait for the saved data, so a student who finished setup isn't sent back to it.
  useEffect(() => {
    if (hydrated) router.replace(setupDone ? "/results" : "/setup");
  }, [hydrated, setupDone, router]);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-bold">My Schedule · Planning Spring 2027</h1>
      <p className="mt-2 text-muted">Opening…</p>
    </main>
  );
}
