"use client";

import React, { useState } from "react";
import { Upload, Link2, Trash2, Loader2, ImagePlus, Check, X } from "lucide-react";

interface LogoUploaderProps {
  logoUrl: string;
  brandName: string;
  isUploading: boolean;
  onFileUpload: (file: File) => void;
  onUrlChange: (url: string) => void;
  error?: string;
}

export function LogoUploader({
  logoUrl,
  brandName,
  isUploading,
  onFileUpload,
  onUrlChange,
  error,
}: LogoUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [urlPopoverOpen, setUrlPopoverOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState(logoUrl);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileUpload(file);
  };

  return (
    <div className="w-full sm:w-[220px] shrink-0 space-y-2 relative">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-700 dark:text-zinc-300">
          Brand Logo <span className="text-rose-500">*</span>
        </span>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`group relative w-full sm:w-[220px] h-[196px] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center overflow-hidden transition-all duration-150 ${
          isDragging
            ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30"
            : error
            ? "border-rose-400 bg-rose-50/40 dark:bg-rose-950/20"
            : "border-slate-300 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800/30 hover:border-indigo-400"
        }`}
      >
        {isUploading ? (
          <div className="flex flex-col items-center gap-2 text-indigo-600 dark:text-indigo-400">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="text-[11px] font-medium">Uploading...</span>
          </div>
        ) : logoUrl ? (
          <>
            <img
              src={logoUrl}
              alt={brandName || "Brand Logo"}
              className="w-full h-full object-contain p-3 bg-white dark:bg-zinc-900"
            />
            <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-3">
              <label className="w-full h-8 rounded-lg bg-white text-slate-900 hover:bg-indigo-50 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition">
                <Upload className="w-3.5 h-3.5" />
                <span>Replace</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onFileUpload(f);
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => onUrlChange("")}
                className="w-full h-8 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>
          </>
        ) : (
          <label className="w-full h-full flex flex-col items-center justify-center p-3 text-center cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 flex items-center justify-center text-slate-400 group-hover:text-indigo-600 mb-2 transition-colors">
              <ImagePlus className="w-5 h-5" />
            </div>
            <span className="text-xs font-medium text-slate-700 dark:text-zinc-200">
              Drop logo here
            </span>
            <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium mt-0.5">
              or browse file
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onFileUpload(f);
              }}
            />
          </label>
        )}
      </div>

      {/* Paste URL Trigger & Helper */}
      <div className="flex items-center justify-between gap-2 whitespace-nowrap">
        <span className="text-[11px] text-slate-400">PNG, JPG or SVG</span>
        <button
          type="button"
          onClick={() => {
            setUrlDraft(logoUrl);
            setUrlPopoverOpen(true);
          }}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
        >
          <Link2 className="w-3 h-3" />
          <span>Paste URL</span>
        </button>
      </div>

      {error && (
        <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">{error}</p>
      )}

      {/* Paste URL Modal */}
      {urlPopoverOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setUrlPopoverOpen(false)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setUrlPopoverOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logo-url-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Link2 className="w-4 h-4" />
                </div>
                <div>
                  <h3
                    id="logo-url-modal-title"
                    className="text-sm font-semibold text-slate-900 dark:text-zinc-100"
                  >
                    Logo Image URL
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Paste a direct PNG, JPG, or SVG image link
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUrlPopoverOpen(false)}
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-zinc-800 inline-flex items-center justify-center transition-colors"
                aria-label="Close URL modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4">
              <div className="group relative rounded-[5px] border border-slate-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-600/20 transition-colors">
                <label
                  htmlFor="logo-url-input"
                  className="absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 !text-[11px] font-medium !text-slate-500 dark:!text-zinc-400 group-focus-within:!text-blue-600 dark:group-focus-within:!text-blue-400 leading-none z-10"
                >
                  Image URL
                </label>
                <input
                  id="logo-url-input"
                  type="url"
                  autoFocus
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      onUrlChange(urlDraft.trim());
                      setUrlPopoverOpen(false);
                    }
                  }}
                  placeholder="https://example.com/brand-logo.png"
                  className="!border-0 !bg-transparent !ring-0 !shadow-none w-full h-11 px-3.5 text-sm text-slate-900 dark:text-zinc-100 focus:outline-none"
                />
              </div>

              {/* Live Preview */}
              <div className="h-28 rounded-xl border border-dashed border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800/40 flex items-center justify-center overflow-hidden p-3">
                {urlDraft.trim() ? (
                  <img
                    src={urlDraft.trim()}
                    alt="Logo URL preview"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-slate-400 dark:text-zinc-500">
                    Logo preview will appear here
                  </span>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-zinc-800/40 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setUrlPopoverOpen(false)}
                className="h-9 px-3.5 rounded-[6px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onUrlChange(urlDraft.trim());
                  setUrlPopoverOpen(false);
                }}
                className="h-9 px-4 rounded-[6px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Apply Logo</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
