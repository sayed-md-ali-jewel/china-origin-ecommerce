"use client";

import React, { useState } from "react";
import {
  Star,
  GripVertical,
  Trash2,
  MoreHorizontal,
  Copy,
  Link2,
  Check,
  Video,
  Image as ImageIcon,
} from "lucide-react";
import { IProductColor, IProductMedia } from "@/types";
import { ModernSelect } from "@/components/ui/ModernSelect";

interface MediaCardProps {
  media: IProductMedia;
  index: number;
  colors: IProductColor[];
  isDragging: boolean;
  isDuplicateUrl: boolean;
  onSetCover: (index: number) => void;
  onUpdateField: (index: number, field: keyof IProductMedia, value: any) => void;
  onRemove: (index: number) => void;
  onMoveKeyboard: (index: number, direction: -1 | 1) => void;
  onDragStart: (index: number) => void;
  onDragOver: (e: React.DragEvent, index: number) => void;
  onDrop: (index: number) => void;
}

export function MediaCard({
  media,
  index,
  colors,
  isDragging,
  isDuplicateUrl,
  onSetCover,
  onUpdateField,
  onRemove,
  onMoveKeyboard,
  onDragStart,
  onDragOver,
  onDrop,
}: MediaCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingUrl, setEditingUrl] = useState(false);
  const [draftUrl, setDraftUrl] = useState(media.url);
  const [copied, setCopied] = useState(false);

  const assignedColor = colors.find(
    (c) => (c._id || c.name) === media.colorId || c.name === media.colorId
  );

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(media.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore
    }
    setMenuOpen(false);
  };

  const commitUrl = () => {
    const trimmed = draftUrl.trim();
    if (trimmed) {
      onUpdateField(index, "url", trimmed);
    }
    setEditingUrl(false);
  };

  return (
    <div
      draggable
      tabIndex={0}
      onDragStart={() => onDragStart(index)}
      onDragOver={(e) => onDragOver(e, index)}
      onDrop={() => onDrop(index)}
      onKeyDown={(e) => {
        if (editingUrl) return;
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          onMoveKeyboard(index, -1);
        } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          onMoveKeyboard(index, 1);
        }
      }}
      className={`group relative rounded-xl border bg-white overflow-hidden transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:bg-zinc-900 ${
        isDragging
          ? "opacity-40 border-dashed border-indigo-400 scale-[0.98]"
          : media.isCover
          ? "border-indigo-500 ring-2 ring-indigo-500/20 shadow-sm"
          : "border-neutral-200/90 hover:border-neutral-300 hover:shadow-xs dark:border-zinc-800 dark:hover:border-zinc-700"
      }`}
    >
      {/* Thumbnail */}
      <div className="relative aspect-[4/4.3] bg-neutral-100 dark:bg-zinc-950 flex items-center justify-center overflow-hidden">
        {media.type === "image" && media.url ? (
          <img
            src={media.url}
            alt={`Product media ${index + 1}`}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : media.type === "video" ? (
          <div className="flex flex-col items-center gap-1.5 text-neutral-500 dark:text-zinc-400">
            <Video className="h-7 w-7" />
            <span className="text-[11px] font-medium">
              {media.provider === "youtube"
                ? "YouTube Video"
                : media.provider === "vimeo"
                ? "Vimeo Video"
                : "Video"}
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1 text-neutral-400">
            <ImageIcon className="h-7 w-7" />
            <span className="text-[11px]">No preview</span>
          </div>
        )}

        {/* Badges (bottom-left so they never overlap top-left drag handle) */}
        {(media.isCover || isDuplicateUrl) && (
          <div className="absolute bottom-2 left-2 z-10 flex flex-wrap gap-1 pointer-events-none">
            {media.isCover && (
              <span className="inline-flex items-center gap-1 rounded-[5px] bg-indigo-600/95 backdrop-blur-xs px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
                <Star className="h-2.5 w-2.5 fill-current" />
                Main Cover
              </span>
            )}
            {isDuplicateUrl && (
              <span className="inline-flex items-center rounded-[5px] bg-amber-500/95 backdrop-blur-xs px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                Shared URL
              </span>
            )}
          </div>
        )}

        {/* Hover Controls Overlay */}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 bg-gradient-to-b from-black/45 via-black/15 to-transparent">
          <span
            className="cursor-grab rounded-[5px] bg-white/95 p-1.5 text-neutral-700 shadow-xs hover:bg-white active:cursor-grabbing"
            title="Drag or use arrow keys to reorder"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </span>

          <div className="flex items-center gap-1">
            {!media.isCover && (
              <button
                type="button"
                onClick={() => onSetCover(index)}
                title="Set as Main Cover"
                className="inline-flex items-center gap-1 rounded-[5px] bg-white/95 px-2 py-1 text-[11px] font-semibold text-neutral-800 shadow-xs hover:bg-indigo-600 hover:text-white transition-colors"
              >
                <Star className="h-3 w-3" />
                Cover
              </button>
            )}
            <button
              type="button"
              onClick={() => onRemove(index)}
              title="Delete media"
              aria-label="Delete media"
              className="rounded-[5px] bg-white/95 p-1.5 text-neutral-700 shadow-xs hover:bg-red-600 hover:text-white transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Footer: Color Assignment & URL Menu */}
      <div className="p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-1.5">
          <div className="relative flex-1 min-w-0 flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full border border-black/15 shrink-0"
              style={{
                backgroundColor: assignedColor?.hex || "#d4d4d8",
              }}
            />
            <ModernSelect
              value={media.colorId || ""}
              onChange={(val) => onUpdateField(index, "colorId", val)}
              ariaLabel="Assign color to media"
              className="w-full min-w-0"
              triggerClassName="h-8 w-full !rounded-[5px] border-neutral-200 bg-neutral-50/70 px-2 text-[11px] font-medium text-neutral-700 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-200"
              options={[
                { value: "", label: "All colors / Shared" },
                ...colors.map((c) => ({
                  value: c._id || c.name,
                  label: c.name,
                })),
              ]}
            />
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Media URL options"
              className="flex h-8 w-8 items-center justify-center rounded-[5px] border border-neutral-200 text-neutral-500 hover:bg-neutral-50 hover:text-neutral-800 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 transition-colors"
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 bottom-full z-30 mb-1.5 w-36 rounded-xl border border-slate-300 bg-white p-1 shadow-none dark:border-zinc-700 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-700 hover:bg-neutral-50 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  Copy URL
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftUrl(media.url);
                    setEditingUrl(true);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-700 hover:bg-neutral-50 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Edit URL
                </button>
              </div>
            )}
          </div>
        </div>

        {editingUrl && (
          <div className="flex items-center gap-1 pt-1">
            <input
              type="text"
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitUrl();
                } else if (e.key === "Escape") {
                  setEditingUrl(false);
                }
              }}
              placeholder="https://..."
              className="h-7 w-full rounded-lg border border-indigo-500 px-2 text-[11px] focus:outline-none dark:bg-zinc-800 dark:text-zinc-100"
            />
            <button
              type="button"
              onClick={commitUrl}
              className="h-7 rounded-lg bg-indigo-600 px-2 text-[11px] font-medium text-white"
            >
              Save
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
