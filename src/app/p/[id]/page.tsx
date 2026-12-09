import Link from "next/link";
import { notFound } from "next/navigation";
import { consumePaste } from "@/lib/db";
import { CopyButton } from "@/components/CopyButton";

export const instant = false;

export default async function ViewPastePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const paste = await consumePaste(id);

  if (!paste) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto max-w-3xl px-4 py-12">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="text-sm font-medium text-indigo-400 hover:text-indigo-300"
            >
              ← New Paste
            </Link>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
              Paste <span className="font-mono text-zinc-400">#{paste.id}</span>
            </h1>
          </div>
          <CopyButton text={paste.content} label="Copy Content" />
        </header>

        <div className="mb-4 flex flex-wrap gap-3 text-xs text-zinc-400">
          <span>Created: {new Date(paste.created_at).toLocaleString()}</span>
          {paste.expires_at && (
            <span>
              • Expires: {new Date(paste.expires_at).toLocaleString()}
            </span>
          )}
          {paste.remaining_views !== null && (
            <span>• Remaining views: {paste.remaining_views}</span>
          )}
        </div>

        <pre className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/70 p-5 font-mono text-sm leading-relaxed text-zinc-100 whitespace-pre-wrap break-words">
          <code>{paste.content}</code>
        </pre>
      </div>
    </main>
  );
}
