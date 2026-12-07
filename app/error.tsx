"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application runtime error:", error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center space-y-4">
      <div className="w-16 h-16 bg-red-50 dark:bg-red-950/40 text-red-600 rounded-full flex items-center justify-center shadow-sm">
        <AlertTriangle className="w-8 h-8" />
      </div>
      <h2 className="font-serif text-2xl font-bold uppercase tracking-wider text-zinc-950 dark:text-white">
        Something Interrupted This Request
      </h2>
      <p className="text-xs text-zinc-500 max-w-md">
        {error.message || "An unexpected error occurred while loading this page."}
      </p>
      <div className="pt-2 flex gap-3">
        <button
          onClick={() => reset()}
          className="px-5 py-2.5 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-bold uppercase tracking-wider rounded inline-flex items-center gap-1.5 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Retry Request
        </button>
        <Link
          href="/"
          className="px-5 py-2.5 border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-bold uppercase tracking-wider rounded"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}

