"use client";

import React, { useState } from "react";
import Link from "next/link";
import { IProduct } from "@/types";
import ProductCard from "@/components/products/ProductCard";
import {
  X,
  Copy,
  Check,
  Lock,
  Globe,
  ShoppingBag,
  Trash2,
  Share2,
  FolderInput,
  FileText,
  Heart,
  LogIn,
} from "lucide-react";
import { toast } from "sonner";

export function WishlistSkeletonGrid() {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 md:gap-x-4 md:gap-y-6 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-7 xl:grid-cols-5 xl:gap-x-6 xl:gap-y-8">
      {Array.from({ length: 10 }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-zinc-200/80 bg-white overflow-hidden animate-pulse dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="aspect-[4/5] bg-zinc-200/80 dark:bg-zinc-800" />
          <div className="p-3.5 space-y-2.5">
            <div className="h-3 w-16 rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-4 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-4 w-1/2 rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-9 w-full rounded-xl bg-zinc-200 dark:bg-zinc-800" />
          </div>
        </div>
      ))}
    </div>
  );
}

interface ShareDialogProps {
  open: boolean;
  itemCount: number;
  onClose: () => void;
}

export function ShareDialog({ open, itemCount, onClose }: ShareDialogProps) {
  const [isPublic, setIsPublic] = useState(true);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const shareUrl =
    typeof window !== "undefined" ? window.location.href : "https://auraapparel.bd/wishlist";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success("Wishlist link copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share wishlist"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl space-y-4 dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
          <div>
            <h3 className="font-serif text-lg font-bold text-zinc-950 dark:text-white">
              Share Wishlist ({itemCount} items)
            </h3>
            <p className="text-xs text-zinc-500">
              Send your shortlist to friends, stylists, or procurement teams.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Privacy toggle */}
        <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/50">
          <div className="flex items-center gap-2.5 text-xs">
            {isPublic ? (
              <Globe className="h-4 w-4 text-emerald-600" />
            ) : (
              <Lock className="h-4 w-4 text-zinc-500" />
            )}
            <div>
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                {isPublic ? "Shareable link enabled" : "Private list"}
              </p>
              <p className="text-[11px] text-zinc-500">
                {isPublic
                  ? "Anyone with the link can view your saved items"
                  : "Only visible to you"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsPublic((p) => !p)}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              isPublic
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                : "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            }`}
          >
            {isPublic ? "Public" : "Private"}
          </button>
        </div>

        {/* Copy link */}
        <div className="flex gap-2">
          <input
            type="text"
            readOnly
            value={shareUrl}
            className="h-10 flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs text-zinc-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300"
          />
          <button
            type="button"
            disabled={!isPublic}
            onClick={handleCopy}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-zinc-950 px-4 text-xs font-bold text-white disabled:opacity-40 dark:bg-white dark:text-zinc-950"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>

        {isPublic && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Check out my Aura Apparel wishlist: ${shareUrl}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-10 items-center justify-center rounded-xl border border-zinc-200 text-xs font-semibold hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              Share on WhatsApp
            </a>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-10 items-center justify-center rounded-xl border border-zinc-200 text-xs font-semibold hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              Share on Facebook
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

interface SelectionActionBarProps {
  selectedCount: number;
  allSelected: boolean;
  collections: string[];
  onToggleSelectAll: () => void;
  onAddSelectedToBag: () => void;
  onRemoveSelected: () => void;
  onMoveSelectedToCollection: (col: string) => void;
  onShareSelected: () => void;
  onCreateRfq: () => void;
}

export function SelectionActionBar({
  selectedCount,
  allSelected,
  collections,
  onToggleSelectAll,
  onAddSelectedToBag,
  onRemoveSelected,
  onMoveSelectedToCollection,
  onShareSelected,
  onCreateRfq,
}: SelectionActionBarProps) {
  const [colMenuOpen, setColMenuOpen] = useState(false);

  if (selectedCount === 0) return null;

  return (
    <div className="sticky bottom-4 z-40 mx-auto max-w-3xl rounded-2xl border border-zinc-800 bg-zinc-950/95 px-4 py-3 text-white shadow-2xl backdrop-blur flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 text-xs">
        <span className="font-bold text-amber-400">{selectedCount} selected</span>
        <button
          type="button"
          onClick={onToggleSelectAll}
          className="text-zinc-300 hover:text-white underline"
        >
          {allSelected ? "Deselect all" : "Select all"}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          onClick={onAddSelectedToBag}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 font-bold text-zinc-950 hover:bg-zinc-200"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          Add to bag
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setColMenuOpen((p) => !p)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/10 px-3 font-semibold hover:bg-white/20"
          >
            <FolderInput className="h-3.5 w-3.5" />
            Move to collection
          </button>
          {colMenuOpen && (
            <div className="absolute bottom-full left-0 mb-2 w-40 rounded-xl border border-zinc-700 bg-zinc-900 p-1 shadow-xl">
              {collections.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    onMoveSelectedToCollection(c);
                    setColMenuOpen(false);
                  }}
                  className="block w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-zinc-200 hover:bg-white/10"
                >
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onCreateRfq}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-amber-600 px-3 font-semibold text-white hover:bg-amber-700"
        >
          <FileText className="h-3.5 w-3.5" />
          RFQ Quote
        </button>

        <button
          type="button"
          onClick={onShareSelected}
          className="inline-flex h-8 items-center gap-1 rounded-lg bg-white/10 px-2.5 font-semibold hover:bg-white/20"
        >
          <Share2 className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onRemoveSelected}
          className="inline-flex h-8 items-center gap-1 rounded-lg bg-rose-600/90 px-3 font-semibold text-white hover:bg-rose-600"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Remove
        </button>
      </div>
    </div>
  );
}

interface WishlistEmptyStateProps {
  isAuthenticated: boolean;
  suggestedProducts: IProduct[];
}

export function WishlistEmptyState({
  isAuthenticated,
  suggestedProducts,
}: WishlistEmptyStateProps) {
  return (
    <div className="space-y-12">
      <div className="rounded-3xl border border-zinc-200 bg-zinc-50/70 px-6 py-14 text-center space-y-4 dark:border-zinc-800 dark:bg-zinc-900/50">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white border border-zinc-200 text-amber-600 shadow-xs dark:bg-zinc-950 dark:border-zinc-800">
          <Heart className="h-7 w-7" />
        </div>
        <div className="space-y-1.5">
          <h2 className="font-serif text-2xl font-bold text-zinc-950 dark:text-white">
            Your wishlist is empty
          </h2>
          <p className="text-xs sm:text-sm text-zinc-500 max-w-md mx-auto">
            Tap the heart on any garment to build your personal shortlist for retail or bulk orders.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/shop?isNewArrival=true"
            className="inline-flex h-11 items-center rounded-xl bg-zinc-950 px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950"
          >
            Explore New Arrivals
          </Link>
          {!isAuthenticated && (
            <Link
              href="/login"
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-5 text-xs font-bold uppercase tracking-wider text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign in to sync
            </Link>
          )}
        </div>
      </div>

      {suggestedProducts.length > 0 && (
        <section className="space-y-5">
          <h3 className="font-serif text-xl font-bold text-zinc-950 dark:text-white">
            Curated Suggestions
          </h3>
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 md:gap-x-4 md:gap-y-6 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-7 xl:grid-cols-5 xl:gap-x-6 xl:gap-y-8">
            {suggestedProducts.slice(0, 5).map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
