"use client";

import Link from "next/link";
import { ArrowLeft, ShoppingBag } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[65vh] flex flex-col items-center justify-center p-6 text-center space-y-4">
      <span className="font-serif text-6xl font-extrabold text-amber-600 dark:text-amber-400">
        404
      </span>
      <h1 className="font-serif text-3xl font-bold uppercase tracking-wider text-zinc-950 dark:text-white">
        Garment or Page Not Found
      </h1>
      <p className="text-xs sm:text-sm text-zinc-500 max-w-md">
        The silhouette, lookbook, or document you were looking for may have been archived or relocated.
      </p>
      <div className="pt-4 flex gap-4">
        <Link
          href="/"
          className="px-6 py-3 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 rounded-lg text-xs font-bold uppercase tracking-widest inline-flex items-center gap-1.5 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Atelier
        </Link>
        <Link
          href="/shop"
          className="px-6 py-3 border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-lg text-xs font-bold uppercase tracking-widest inline-flex items-center gap-1.5 transition"
        >
          <ShoppingBag className="w-4 h-4" /> Shop All Styles
        </Link>
      </div>
    </div>
  );
}

