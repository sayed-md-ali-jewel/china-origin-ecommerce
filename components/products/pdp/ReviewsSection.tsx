"use client";

import React, { useMemo, useState } from "react";
import { Star, CheckCircle2, X, Camera, MessageSquarePlus } from "lucide-react";
import { IReview } from "@/types";
import { toast } from "sonner";

interface ReviewsSectionProps {
  productId: string;
  initialReviews: IReview[];
  averageRating: number;
  reviewCount: number;
}

export function ReviewsSection({
  productId,
  initialReviews,
  averageRating,
  reviewCount,
}: ReviewsSectionProps) {
  const [reviews, setReviews] = useState<IReview[]>(initialReviews);
  const [sortBy, setSortBy] = useState<"newest" | "highest" | "photos">("newest");
  const [modalOpen, setModalOpen] = useState(false);

  const [rating, setRating] = useState(5);
  const [fitScale, setFitScale] = useState<1 | 2 | 3>(2); // 1=small, 2=true, 3=large
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const distribution = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    reviews.forEach((r) => {
      const idx = Math.min(5, Math.max(1, Math.round(r.rating))) - 1;
      counts[idx] += 1;
    });
    const total = reviews.length || 1;
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star - 1],
      pct: Math.round((counts[star - 1] / total) * 100),
    }));
  }, [reviews]);

  const sortedReviews = useMemo(() => {
    const list = [...reviews];
    if (sortBy === "highest") {
      list.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === "photos") {
      return list.filter((r: any) => Boolean(r.image));
    }
    return list;
  }, [reviews, sortBy]);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setPhotoPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmitting(true);
    try {
      const fitLabel =
        fitScale === 1 ? "Runs small" : fitScale === 3 ? "Runs large" : "True to size";
      const composedComment = [
        title.trim() ? `${title.trim()} — ` : "",
        comment.trim(),
        ` (Fit: ${fitLabel})`,
      ].join("");

      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          rating,
          comment: composedComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Please sign in to submit a review");

      setReviews((prev) => [
        {
          ...data.review,
          user: { name: "You" },
        },
        ...prev,
      ]);
      toast.success("Thank you! Your review has been posted.");
      setTitle("");
      setComment("");
      setPhotoPreview("");
      setModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Could not submit review");
    } finally {
      setSubmitting(false);
    }
  };

  const displayAvg =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : (averageRating || 5.0).toFixed(1);

  return (
    <section
      id="customer-reviews"
      className="pt-12 border-t border-zinc-200 dark:border-zinc-800 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold tracking-tight text-[var(--sf-title)] dark:text-white">
            Customer Reviews ({reviews.length || reviewCount})
          </h2>
          <p className="text-xs text-[var(--sf-subtitle)] dark:text-zinc-400">
            Verified buyer feedback on fabric, drape, and sizing.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--sf-btn-bg)] px-5 text-xs font-bold uppercase tracking-wider text-[var(--sf-btn-text)] hover:bg-[var(--sf-btn-hover)] transition-colors dark:bg-white dark:text-zinc-950"
        >
          <MessageSquarePlus className="h-4 w-4" />
          Write a Review
        </button>
      </div>

      {/* Summary & Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 rounded-2xl border border-zinc-200 bg-zinc-50/60 p-5 dark:border-zinc-800 dark:bg-zinc-900/50">
        <div className="md:col-span-4 flex flex-col justify-center items-start md:border-r md:border-zinc-200 dark:md:border-zinc-800 md:pr-6">
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-bold tabular-nums text-zinc-950 dark:text-white">
              {displayAvg}
            </span>
            <span className="text-xs text-zinc-500">/ 5.0</span>
          </div>
          <div className="mt-1.5 flex items-center gap-1 text-amber-500">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} className="h-4 w-4 fill-current" />
            ))}
          </div>
          <p className="mt-1.5 text-xs text-zinc-500">
            Based on {reviews.length} review{reviews.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="md:col-span-8 space-y-2">
          {distribution.map((row) => (
            <div key={row.star} className="flex items-center gap-3 text-xs">
              <span className="w-8 font-semibold text-zinc-700 dark:text-zinc-300 tabular-nums">
                {row.star} ★
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all"
                  style={{ width: `${row.pct}%` }}
                />
              </div>
              <span className="w-8 text-right text-zinc-500 tabular-nums">
                {row.count}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Sort & Filter */}
      {reviews.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "newest", label: "Newest" },
              { id: "highest", label: "Highest Rated" },
              { id: "photos", label: "With Photos" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSortBy(opt.id)}
              className={`h-8 rounded-full border px-3.5 text-xs font-medium transition-colors ${
                sortBy === opt.id
                  ? "border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                  : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {/* Review List / Empty State */}
      {sortedReviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 py-10 text-center space-y-2 dark:border-zinc-800">
          <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
            Be the first to review and help others find their fit
          </p>
          <p className="text-xs text-zinc-500">
            Share your thoughts on sizing, fabric hand-feel, and tailoring.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedReviews.map((rev) => (
            <div
              key={rev._id}
              className="rounded-2xl border border-zinc-200/80 bg-white p-5 space-y-2.5 dark:border-zinc-800 dark:bg-zinc-900/60"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    {(rev.user as any)?.name || "Verified Buyer"}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    Verified purchase
                  </span>
                </div>
                <div className="flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
              </div>
              <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                {rev.comment}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Write a Review Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Write a Review"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-bg)] p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--sf-border)] dark:border-zinc-800">
              <h3 className="font-serif text-lg font-bold text-[var(--sf-title)] dark:text-white">
                Write a Review
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Overall Rating
                </label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRating(star)}
                      className="text-amber-500 hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= rating ? "fill-current" : "text-zinc-300 dark:text-zinc-700"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  How did it fit?
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { val: 1, label: "Runs small" },
                      { val: 2, label: "True to size" },
                      { val: 3, label: "Runs large" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setFitScale(opt.val)}
                      className={`h-9 rounded-xl border font-medium transition-colors ${
                        fitScale === opt.val
                          ? "border-[var(--sf-tab-active-bg)] bg-[var(--sf-tab-active-bg)] text-[var(--sf-tab-active-text)] dark:border-white dark:bg-white dark:text-zinc-950"
                          : "border-[var(--sf-border)] text-[var(--sf-subtitle)] hover:border-[var(--sf-accent)] dark:border-zinc-700 dark:text-zinc-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Review Title (Optional)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Crisp drape & comfortable waist"
                  className="h-10 w-full rounded-xl border border-[var(--sf-border)] bg-[var(--sf-page-bg)] px-3 text-[var(--sf-title)] focus:outline-none focus:border-[var(--sf-accent)] dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Your Review
                </label>
                <textarea
                  required
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share details on fabric, stitching, and fit..."
                  className="w-full rounded-xl border border-[var(--sf-border)] bg-[var(--sf-page-bg)] p-3 text-[var(--sf-title)] focus:outline-none focus:border-[var(--sf-accent)] dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>

              <div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--sf-border)] px-3 py-2 font-medium text-[var(--sf-title)] hover:border-[var(--sf-accent)] dark:border-zinc-700 dark:text-zinc-300">
                  <Camera className="h-4 w-4" />
                  <span>{photoPreview ? "Change Photo" : "Add Photo (Optional)"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                </label>
                {photoPreview && (
                  <img
                    src={photoPreview}
                    alt="Review upload"
                    className="mt-2 h-16 w-16 rounded-lg object-cover border border-zinc-200"
                  />
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--sf-border)] dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-10 rounded-xl border border-[var(--sf-border)] px-4 font-medium text-[var(--sf-title)] hover:border-[var(--sf-accent)] dark:border-zinc-700 dark:text-zinc-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-10 rounded-xl bg-[var(--sf-btn-bg)] px-5 font-bold uppercase tracking-wider text-[var(--sf-btn-text)] hover:bg-[var(--sf-btn-hover)] disabled:opacity-50 dark:bg-white dark:text-zinc-950"
                >
                  {submitting ? "Posting..." : "Submit Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
