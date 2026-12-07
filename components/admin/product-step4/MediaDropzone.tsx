"use client";

import React, { useState } from "react";
import { Upload, Loader2, CheckCircle2 } from "lucide-react";

export interface UploadProgressItem {
  id: string;
  name: string;
  progress: number;
  done: boolean;
}

interface MediaDropzoneProps {
  isUploading: boolean;
  uploads: UploadProgressItem[];
  onFilesSelected: (files: FileList | null) => void;
}

export function MediaDropzone({
  isUploading,
  uploads,
  onFilesSelected,
}: MediaDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  return (
    <div className="space-y-2.5">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          onFilesSelected(e.dataTransfer.files);
        }}
        className={`flex items-center justify-center gap-3 rounded-xl border-2 border-dashed cursor-pointer transition-all duration-200 ${
          isDragging
            ? "h-36 border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30"
            : "h-24 border-neutral-200 bg-neutral-50/60 hover:border-indigo-400 hover:bg-indigo-50/30 dark:border-zinc-700 dark:bg-zinc-900/40 dark:hover:border-indigo-500"
        }`}
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-xs border border-neutral-200/80 dark:bg-zinc-800 dark:border-zinc-700">
          {isUploading ? (
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          ) : (
            <Upload className="h-5 w-5 text-indigo-600" />
          )}
        </div>
        <div className="text-left">
          <p className="text-xs font-semibold text-neutral-800 dark:text-zinc-100">
            {isDragging
              ? "Drop images to upload"
              : isUploading
              ? "Uploading product images..."
              : "Drag & drop product images, or click to browse"}
          </p>
          <p className="text-[11px] text-neutral-500 dark:text-zinc-400">
            PNG, JPG, WEBP supported · Multiple files allowed
          </p>
        </div>
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => {
            onFilesSelected(e.target.files);
            e.target.value = "";
          }}
          className="hidden"
        />
      </label>

      {uploads.length > 0 && (
        <div className="space-y-1.5 rounded-xl border border-neutral-200 bg-neutral-50/70 p-2.5 dark:border-zinc-800 dark:bg-zinc-900/60">
          {uploads.map((item) => (
            <div key={item.id} className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-neutral-700 dark:text-zinc-300 truncate max-w-[220px]">
                  {item.name}
                </span>
                <span className="inline-flex items-center gap-1 text-neutral-500 tabular-nums">
                  {item.done ? (
                    <>
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                      Uploaded
                    </>
                  ) : (
                    `${item.progress}%`
                  )}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-zinc-800">
                <div
                  className={`h-full transition-all duration-200 ${
                    item.done ? "bg-emerald-500" : "bg-indigo-600"
                  }`}
                  style={{ width: `${item.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
