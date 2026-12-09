"use client";

import { useState } from "react";
import Link from "next/link";
import { CopyButton } from "@/components/CopyButton";

interface CreatedPaste {
  id: string;
  url: string;
  expires_at: string | null;
  max_views: number | null;
}

export default function HomePage() {
  const [content, setContent] = useState("");
  const [ttlOption, setTtlOption] = useState<string>("");
  const [customTtl, setCustomTtl] = useState<string>("");
  const [maxViews, setMaxViews] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedPaste | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreated(null);

    if (!content.trim()) {
      setError("Please enter some text content.");
      return;
    }

    let ttlSeconds: number | undefined;
    if (ttlOption === "custom") {
      const parsed = Number(customTtl);
      if (!Number.isInteger(parsed) || parsed < 1) {
        setError("Custom expiration must be a positive integer (seconds).");
        return;
      }
      ttlSeconds = parsed;
    } else if (ttlOption !== "") {
      ttlSeconds = Number(ttlOption);
    }

    let parsedMaxViews: number | undefined;
    if (maxViews.trim() !== "") {
      const parsed = Number(maxViews);
      if (!Number.isInteger(parsed) || parsed < 1) {
        setError("Max views must be a positive integer.");
        return;
      }
      parsedMaxViews = parsed;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/pastes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          ...(ttlSeconds !== undefined ? { ttl_seconds: ttlSeconds } : {}),
          ...(parsedMaxViews !== undefined ? { max_views: parsedMaxViews } : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create paste.");
        return;
      }

      setCreated(data);
      setContent("");
    } catch {
      setError("Network error while creating paste.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto max-w-3xl px-4 py-12">
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Pastebin
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Store and share text snippets with optional time or view-count
            expiration.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-6 shadow-lg"
        >
          <div>
            <label
              htmlFor="content"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Paste Content
            </label>
            <textarea
              id="content"
              rows={10}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste your text, code, or notes here..."
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3 font-mono text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ttl"
                className="mb-1.5 block text-sm font-medium text-zinc-300"
              >
                Expiration (Time)
              </label>
              <select
                id="ttl"
                value={ttlOption}
                onChange={(e) => setTtlOption(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
              >
                <option value="">Never</option>
                <option value="60">1 minute</option>
                <option value="600">10 minutes</option>
                <option value="3600">1 hour</option>
                <option value="86400">1 day</option>
                <option value="custom">Custom (seconds)</option>
              </select>
              {ttlOption === "custom" && (
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={customTtl}
                  onChange={(e) => setCustomTtl(e.target.value)}
                  placeholder="Seconds (e.g. 120)"
                  className="mt-2 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="maxViews"
                className="mb-1.5 block text-sm font-medium text-zinc-300"
              >
                Max Views (Optional)
              </label>
              <input
                id="maxViews"
                type="number"
                min={1}
                step={1}
                value={maxViews}
                onChange={(e) => setMaxViews(e.target.value)}
                placeholder="Unlimited"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-800/60 bg-red-950/50 px-4 py-2.5 text-sm text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Creating Paste..." : "Create Shareable Link"}
          </button>
        </form>

        {created && (
          <section className="mt-6 rounded-xl border border-emerald-800/60 bg-emerald-950/30 p-5">
            <h2 className="text-sm font-semibold text-emerald-300">
              Paste Created
            </h2>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Link
                href={`/p/${created.id}`}
                className="truncate font-mono text-sm text-indigo-300 underline hover:text-indigo-200"
              >
                {created.url}
              </Link>
              <div className="flex items-center gap-2">
                <CopyButton text={created.url} label="Copy Link" />
                <Link
                  href={`/p/${created.id}`}
                  className="rounded-lg bg-zinc-800 px-3 py-1.5 text-sm font-medium text-zinc-100 transition hover:bg-zinc-700"
                >
                  View
                </Link>
              </div>
            </div>
            {(created.expires_at || created.max_views !== null) && (
              <p className="mt-3 text-xs text-zinc-400">
                {created.expires_at &&
                  `Expires at: ${new Date(created.expires_at).toLocaleString()} `}
                {created.max_views !== null &&
                  `• Max views: ${created.max_views}`}
              </p>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
