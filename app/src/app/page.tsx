import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-bold">My Schedule · Planning Spring 2027</h1>
      <p className="mt-2 text-neutral-600">Current term: Fall 2026</p>
      <Link href="/state" className="mt-6 inline-block text-sm text-blue-700 underline">
        Saved data (for testing)
      </Link>
    </main>
  );
}
