"use client";

import React, { useMemo, useState } from "react";
import { X, Link2, Video, Image as ImageIcon, Plus } from "lucide-react";
import { IProductColor, IProductMedia } from "@/types";
import { ModernSelect } from "@/components/ui/ModernSelect";

interface AddMediaModalProps {
  open: boolean;
  colors: IProductColor[];
  onClose: () => void;
  onAdd: (item: Omit<IProductMedia, "order" | "isCover">) => void;
}

function detectMediaType(url: string): {
  type: "image" | "video";
  provider: "upload" | "youtube" | "vimeo";
} {
  const lower = url.toLowerCase();
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    return { type: "video", provider: "youtube" };
  }
  if (lower.includes("vimeo.com")) {
    return { type: "video", provider: "vimeo" };
  }
  if (lower.endsWith(".mp4") || lower.endsWith(".webm") || lower.endsWith(".mov")) {
    return { type: "video", provider: "upload" };
  }
  return { type: "image", provider: "upload" };
}

export function AddMediaModal({ open, colors, onClose, onAdd }: AddMediaModalProps) {
  const [url, setUrl] = useState("");
  const [colorId, setColorId] = useState("");

  const detected = useMemo(() => detectMediaType(url), [url]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) return;
    onAdd({
      url: trimmed,
      type: detected.type,
      provider: detected.provider,
      colorId: colorId || undefined,
    });
    setUrl("");
    setColorId("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <Link2 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-zinc-100">
                Add Image URL or Video
              </h3>
              <p className="text-[11px] text-neutral-500 dark:text-zinc-400">
                Auto-detects images, MP4, YouTube, and Vimeo links.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-zinc-300 mb-1">
              Media URL
            </label>
            <input
              type="url"
              required
              autoFocus
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/image.jpg or YouTube link"
              className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-xs text-neutral-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
            {url.trim() && (
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-neutral-500">
                {detected.type === "video" ? (
                  <Video className="h-3.5 w-3.5 text-indigo-600" />
                ) : (
                  <ImageIcon className="h-3.5 w-3.5 text-emerald-600" />
                )}
                <span>
                  Detected:{" "}
                  <strong className="text-neutral-800 dark:text-zinc-200 capitalize">
                    {detected.provider === "youtube"
                      ? "YouTube Video"
                      : detected.provider === "vimeo"
                      ? "Vimeo Video"
                      : detected.type}
                  </strong>
                </span>
              </div>
            )}
          </div>

          {url.trim() && detected.type === "image" && (
            <div className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 h-36 flex items-center justify-center dark:border-zinc-700 dark:bg-zinc-800">
              <img
                src={url}
                alt="Preview"
                className="h-full w-full object-contain"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-zinc-300 mb-1">
              Assign to Color
            </label>
            <ModernSelect
              value={colorId}
              onChange={setColorId}
              className="w-full"
              triggerClassName="w-full h-10"
              options={[
                { value: "", label: "All colors / Shared" },
                ...colors.map((c) => ({ value: c._id || c.name, label: c.name })),
              ]}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-xl border border-neutral-200 px-3.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Media
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
