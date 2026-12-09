import Link from "next/link";

export default function PasteNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 text-zinc-100">
      <div className="max-w-md rounded-xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
        <h1 className="text-2xl font-bold text-white">Paste Unavailable</h1>
        <p className="mt-2 text-sm text-zinc-400">
          This paste does not exist, has expired, or has reached its maximum
          view limit.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          Create a New Paste
        </Link>
      </div>
    </main>
  );
}
