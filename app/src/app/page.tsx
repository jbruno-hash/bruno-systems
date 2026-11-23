import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-bold">My Schedule · Planning Spring 2027</h1>
      <p className="mt-2 text-muted">Current term: Fall 2026</p>
      <Link
        href="/setup"
        className="mt-6 inline-block rounded-lg border border-accent bg-accent px-4 py-2 font-semibold text-white"
      >
        Set up my schedule →
      </Link>
      <div>
        <Link href="/state" className="mt-6 inline-block text-sm text-accent underline">
          Saved data (for testing)
        </Link>
      </div>
    </main>
  );
}
