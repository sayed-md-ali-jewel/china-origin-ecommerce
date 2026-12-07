"use client";

import React, { useRef, useState } from "react";
import { GripVertical, Plus, Trash2, Check } from "lucide-react";

interface BulletListEditorProps {
  bullets: string[];
  onChange: (next: string[]) => void;
  suggestedBullets?: string[];
  maxPoints?: number;
}

export function BulletListEditor({
  bullets,
  onChange,
  suggestedBullets = [],
  maxPoints = 8,
}: BulletListEditorProps) {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const updateAt = (idx: number, val: string) => {
    const next = [...bullets];
    next[idx] = val;
    onChange(next);
  };

  const removeAt = (idx: number) => {
    const next = bullets.filter((_, i) => i !== idx);
    onChange(next.length > 0 ? next : [""]);
  };

  const insertAfter = (idx: number) => {
    if (bullets.length >= maxPoints) return;
    const next = [...bullets];
    next.splice(idx + 1, 0, "");
    onChange(next);
    setTimeout(() => {
      inputRefs.current[idx + 1]?.focus();
    }, 20);
  };

  const addSuggested = (text: string) => {
    if (bullets.some((b) => b.trim().toLowerCase() === text.toLowerCase())) return;
    const emptyIdx = bullets.findIndex((b) => !b.trim());
    if (emptyIdx > -1) {
      updateAt(emptyIdx, text);
      return;
    }
    if (bullets.length < maxPoints) {
      onChange([...bullets, text]);
    }
  };

  const handleDrop = (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx) {
      setDragIdx(null);
      return;
    }
    const next = [...bullets];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(targetIdx, 0, moved);
    onChange(next);
    setDragIdx(null);
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {bullets.map((bullet, idx) => (
          <div
            key={idx}
            draggable
            onDragStart={() => setDragIdx(idx)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDrop(idx)}
            className={`group flex items-center gap-2 px-2.5 h-10 rounded-[5px] border bg-white dark:bg-zinc-900 transition-colors ${
              dragIdx === idx
                ? "border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/30 opacity-75"
                : "border-slate-300/90 dark:border-zinc-700 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-600/20"
            }`}
          >
            <span
              className="cursor-grab text-slate-300 hover:text-slate-500 dark:text-zinc-600 dark:hover:text-zinc-400 shrink-0"
              title="Drag to reorder"
              aria-label="Drag to reorder"
            >
              <GripVertical className="w-4 h-4" />
            </span>

            <span className="w-5 h-5 rounded-[4px] bg-slate-100 dark:bg-zinc-800 text-[11px] font-semibold text-slate-500 dark:text-zinc-400 inline-flex items-center justify-center select-none shrink-0">
              {idx + 1}
            </span>

            <input
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              type="text"
              value={bullet}
              onChange={(e) => updateAt(idx, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  insertAfter(idx);
                } else if (e.key === "Backspace" && bullet === "" && bullets.length > 1) {
                  e.preventDefault();
                  removeAt(idx);
                  setTimeout(() => {
                    inputRefs.current[Math.max(0, idx - 1)]?.focus();
                  }, 20);
                }
              }}
              placeholder="Press Enter to add next highlight..."
              aria-label={`Bullet point ${idx + 1}`}
              className="!border-0 !bg-transparent !ring-0 !shadow-none flex-1 h-full px-1 text-sm text-slate-900 dark:text-zinc-100 focus:outline-none"
            />

            <button
              type="button"
              onClick={() => removeAt(idx)}
              className="p-1.5 text-slate-300 group-hover:text-slate-400 hover:!text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-[4px] transition-colors shrink-0"
              title="Remove point"
              aria-label={`Remove bullet point ${idx + 1}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Add Button + Suggested Points */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
        <button
          type="button"
          disabled={bullets.length >= maxPoints}
          onClick={() => insertAfter(bullets.length - 1)}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[5px] border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 hover:bg-indigo-100/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold transition-colors disabled:opacity-40"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Point</span>
        </button>

        <span className="text-[11px] text-slate-400">
          {bullets.filter((b) => b.trim()).length} / {maxPoints} points • Enter to add, Backspace on empty to delete
        </span>
      </div>

      {suggestedBullets.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-medium text-slate-400 mr-1">
            Suggested:
          </span>
          {suggestedBullets.map((sb) => {
            const added = bullets.some(
              (b) => b.trim().toLowerCase() === sb.toLowerCase()
            );
            return (
              <button
                key={sb}
                type="button"
                disabled={added || bullets.length >= maxPoints}
                onClick={() => addSuggested(sb)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                  added
                    ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                    : "bg-slate-50 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:border-indigo-300 hover:text-indigo-700 disabled:opacity-40"
                }`}
              >
                {added ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                <span>{sb}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
