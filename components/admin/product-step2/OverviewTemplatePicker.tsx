"use client";

import React, { useEffect, useState } from "react";
import { Check, ChevronDown, FileText, Plus, Sparkles, Trash2, X } from "lucide-react";
import { toast } from "sonner";

export interface SavedOverviewTemplate {
  _id: string;
  title: string;
  subCategory: string;
  content: string;
}

interface OverviewTemplatePickerProps {
  subCategory: string;
  defaultOverview: string;
  currentDescription: string;
  onSelectOverview: (text: string) => void;
}

export function OverviewTemplatePicker({
  subCategory,
  defaultOverview,
  currentDescription,
  onSelectOverview,
}: OverviewTemplatePickerProps) {
  const [open, setOpen] = useState(false);
  const [templates, setTemplates] = useState<SavedOverviewTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");

  const labelCategory = subCategory || "Apparel";

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview-templates", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setTemplates(data.templates || []);
    } catch {
      // ignore silent fetch failure
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadTemplates();
    }
  }, [open]);

  const handleSaveTemplate = async (titleToSave: string, contentToSave: string) => {
    const cleanTitle = titleToSave.trim();
    const cleanContent = contentToSave.trim();
    if (!cleanTitle || !cleanContent) {
      toast.error("Enter both a template title and overview text");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/overview-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: cleanTitle,
          subCategory: labelCategory,
          content: cleanContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save template");
      setTemplates((prev) => [data.template, ...prev]);
      setNewTitle("");
      setNewContent("");
      setCreating(false);
      toast.success(`Saved "${cleanTitle}" for reuse`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save overview template");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTemplate = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/admin/overview-templates?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setTemplates((prev) => prev.filter((t) => t._id !== id));
      toast.success("Template removed");
    } catch {
      toast.error("Failed to remove template");
    }
  };

  return (
    <div className="relative flex items-center">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[5px] border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100/70 dark:hover:bg-indigo-950/60 transition-colors"
      >
        <FileText className="w-3.5 h-3.5" />
        <span>Use {labelCategory} Overview</span>
        <ChevronDown className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="overview-templates-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="overview-templates-modal-title"
                    className="text-sm font-semibold text-slate-900 dark:text-zinc-100"
                  >
                    Overview Templates
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                    Pick a preset for {labelCategory} or write a reusable template
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setCreating((v) => !v);
                    if (!creating && !newContent && currentDescription.trim()) {
                      setNewContent(currentDescription);
                    }
                  }}
                  className="inline-flex items-center gap-1 h-8 px-3 rounded-[5px] border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100/70 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>{creating ? "Cancel" : "Write New"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-zinc-800 inline-flex items-center justify-center transition-colors"
                  aria-label="Close templates modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              {creating && (
                <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-zinc-950/60 border border-slate-200 dark:border-zinc-800 space-y-3">
                  <div className="group relative rounded-[5px] border border-slate-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                    <span className="pointer-events-none absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 text-[11px] font-medium text-slate-500 group-focus-within:text-blue-600 leading-none z-10">
                      Template Title
                    </span>
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder={`e.g. ${labelCategory} Stretch Fit`}
                      className="!border-0 !bg-transparent !ring-0 !shadow-none w-full h-10 px-3 text-xs text-slate-900 dark:text-zinc-100 focus:outline-none"
                    />
                  </div>
                  <div className="group relative rounded-[5px] border border-slate-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                    <span className="pointer-events-none absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 text-[11px] font-medium text-slate-500 group-focus-within:text-blue-600 leading-none z-10">
                      Overview Copy
                    </span>
                    <textarea
                      rows={3}
                      value={newContent}
                      onChange={(e) => setNewContent(e.target.value)}
                      placeholder="Write reusable overview copy..."
                      className="!border-0 !bg-transparent !ring-0 !shadow-none w-full p-3 text-xs text-slate-900 dark:text-zinc-100 resize-none focus:outline-none"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setCreating(false)}
                      className="h-8 px-3 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSaveTemplate(newTitle, newContent)}
                      className="inline-flex items-center gap-1 h-8 px-3.5 rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{saving ? "Saving..." : "Save Template"}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                {/* Built-in default preset */}
                <button
                  type="button"
                  onClick={() => {
                    onSelectOverview(defaultOverview);
                    setOpen(false);
                  }}
                  className="w-full text-left p-3.5 rounded-xl border border-indigo-200/90 dark:border-indigo-800/70 bg-indigo-50/50 dark:bg-indigo-950/30 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                      <Sparkles className="w-3.5 h-3.5" />
                      Default {labelCategory} Preset
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-[4px] bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                      Recommended
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 line-clamp-2 mt-1.5 leading-relaxed">
                    {defaultOverview}
                  </p>
                </button>

                {loading && templates.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-4">
                    Loading saved templates...
                  </p>
                )}

                {templates.map((tpl) => (
                  <div
                    key={tpl._id}
                    onClick={() => {
                      onSelectOverview(tpl.content);
                      setOpen(false);
                    }}
                    className="group w-full text-left p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                        {tpl.title}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-[4px] bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
                          {tpl.subCategory}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteTemplate(e, tpl._id)}
                          title="Delete template"
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 opacity-0 group-hover:opacity-100 transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 line-clamp-2 mt-1.5 leading-relaxed">
                      {tpl.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
