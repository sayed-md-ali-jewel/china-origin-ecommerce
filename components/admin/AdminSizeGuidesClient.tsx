"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Pencil, Save, X, Ruler, Loader2 } from "lucide-react";
import { toast } from "sonner";

export interface SizeGuideItem {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  headers: string[];
  rows: string[][];
}

interface AdminSizeGuidesClientProps {
  initialGuides: SizeGuideItem[];
}

export default function AdminSizeGuidesClient({
  initialGuides,
}: AdminSizeGuidesClientProps) {
  const [guides, setGuides] = useState<SizeGuideItem[]>(initialGuides);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [headers, setHeaders] = useState<string[]>(["Size", "Chest", "Waist", "Length"]);
  const [rows, setRows] = useState<string[][]>([
    ["S", '36 - 38"', '30 - 32"', '28"'],
    ["M", '38 - 40"', '32 - 34"', '29"'],
    ["L", '40 - 42"', '34 - 36"', '30"'],
  ]);

  useEffect(() => {
    if (!modalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [modalOpen]);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setDescription("");
    setHeaders(["Size", "Chest", "Waist", "Length"]);
    setRows([
      ["S", '36 - 38"', '30 - 32"', '28"'],
      ["M", '38 - 40"', '32 - 34"', '29"'],
      ["L", '40 - 42"', '34 - 36"', '30"'],
    ]);
  };

  const openCreateModal = () => {
    resetForm();
    setModalOpen(true);
  };

  const startEdit = (guide: SizeGuideItem) => {
    setEditingId(guide._id);
    setName(guide.name);
    setDescription(guide.description || "");
    setHeaders(guide.headers.length ? [...guide.headers] : ["Size", "Chest"]);
    setRows(guide.rows.length ? guide.rows.map((r) => [...r]) : [["S", ""]]);
    setModalOpen(true);
  };

  const addColumn = () => {
    setHeaders((prev) => [...prev, `Measure ${prev.length}`]);
    setRows((prev) => prev.map((r) => [...r, ""]));
  };

  const removeColumn = (colIdx: number) => {
    if (headers.length <= 2) {
      toast.error("At least 2 columns are required");
      return;
    }
    setHeaders((prev) => prev.filter((_, i) => i !== colIdx));
    setRows((prev) => prev.map((r) => r.filter((_, i) => i !== colIdx)));
  };

  const addRow = () => {
    setRows((prev) => [...prev, headers.map((_, i) => (i === 0 ? "XL" : ""))]);
  };

  const removeRow = (rowIdx: number) => {
    if (rows.length <= 1) {
      toast.error("At least 1 row is required");
      return;
    }
    setRows((prev) => prev.filter((_, i) => i !== rowIdx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Size guide name is required");
      return;
    }

    setIsSaving(true);
    try {
      const url = editingId ? `/api/size-guides/${editingId}` : "/api/size-guides";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, headers, rows }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save size guide");

      if (editingId) {
        setGuides((prev) => prev.map((g) => (g._id === editingId ? data : g)));
        toast.success("Size guide updated");
      } else {
        setGuides((prev) => [...prev, data]);
        toast.success("Size guide created");
      }
      resetForm();
      setModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to save size guide");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this size guide chart?")) return;
    try {
      const res = await fetch(`/api/size-guides/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete size guide");
      setGuides((prev) => prev.filter((g) => g._id !== id));
      if (editingId === id) resetForm();
      toast.success("Size guide deleted");
    } catch (err: any) {
      toast.error(err.message || "Delete failed");
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar + Saved Size Guides Grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
              Saved Measurement Charts
            </h2>
            <span className="px-2 py-0.5 rounded-[5px] bg-slate-100 dark:bg-zinc-800 border border-[#E8EAEF] dark:border-zinc-700 text-[11px] font-semibold text-slate-600 dark:text-zinc-300 tabular-nums">
              {guides.length}
            </span>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Size Guide</span>
          </button>
        </div>

        {guides.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-[#E8EAEF] dark:border-zinc-800 bg-white dark:bg-zinc-900 py-12 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-zinc-200">
              No size guides created yet
            </p>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Click &ldquo;Create Size Guide&rdquo; to add your first measurement chart.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            {guides.map((guide) => (
              <div
                key={guide._id}
                className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 hover:border-indigo-300 dark:hover:border-indigo-700 rounded-[12px] p-4 space-y-3 transition-colors"
              >
                <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-[#E8EAEF]/80 dark:border-zinc-800">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 truncate">
                        {guide.name}
                      </h4>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-[5px] bg-slate-100 dark:bg-zinc-800 border border-[#E8EAEF] dark:border-zinc-700 text-slate-500 dark:text-zinc-400">
                        {guide.slug}
                      </span>
                    </div>
                    {guide.description && (
                      <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                        {guide.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(guide)}
                      title="Edit size guide"
                      aria-label="Edit size guide"
                      className="w-7 h-7 rounded-[6px] bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 inline-flex items-center justify-center transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(guide._id)}
                      className="w-7 h-7 rounded-[6px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center justify-center transition-colors"
                      title="Delete size guide"
                      aria-label="Delete size guide"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto border border-[#E8EAEF] dark:border-zinc-800 rounded-[8px]">
                  <table className="w-full text-[11px] text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/90 dark:bg-zinc-800/70 border-b border-[#E8EAEF] dark:border-zinc-700 divide-x divide-[#E8EAEF]/70 dark:divide-zinc-700 text-slate-500 dark:text-zinc-400 font-semibold uppercase tracking-wider">
                        {guide.headers.map((h, i) => (
                          <th key={i} className="py-2 px-3">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-slate-600 dark:text-zinc-300">
                      {guide.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className="divide-x divide-slate-100 dark:divide-zinc-800"
                        >
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`py-1.5 px-3 tabular-nums ${
                                cIdx === 0 ? "font-semibold text-slate-900 dark:text-zinc-100" : ""
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Size Guide Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="size-guide-modal-title"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
            className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[12px] shadow-xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-[#E8EAEF] dark:border-zinc-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-[8px] bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Ruler className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="size-guide-modal-title"
                    className="text-sm font-semibold text-slate-900 dark:text-zinc-50 truncate"
                  >
                    {editingId ? "Edit Size Guide Chart" : "Create New Size Guide Chart"}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                    Saved charts appear automatically in the Product Form&apos;s Size Guide selector.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="w-8 h-8 rounded-[6px] text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-zinc-800 inline-flex items-center justify-center transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Row 1: Chart Title */}
              <div className="group relative rounded-[5px] border border-slate-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-600/20 transition-colors">
                <label
                  htmlFor="size-guide-name"
                  className="absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 !text-[11px] font-medium !text-slate-500 dark:!text-zinc-400 group-focus-within:!text-blue-600 dark:group-focus-within:!text-blue-400 leading-none z-10"
                >
                  Chart Name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="size-guide-name"
                  type="text"
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Slim Fit Dress Shirts"
                  required
                  className="!border-0 !bg-transparent !ring-0 !shadow-none w-full h-11 px-3.5 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              {/* Row 2: Short Summary */}
              <div className="group relative rounded-[5px] border border-slate-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-600/20 transition-colors">
                <label
                  htmlFor="size-guide-summary"
                  className="absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 !text-[11px] font-medium !text-slate-500 dark:!text-zinc-400 group-focus-within:!text-blue-600 dark:group-focus-within:!text-blue-400 leading-none z-10"
                >
                  Short Summary
                </label>
                <input
                  id="size-guide-summary"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. XS–XXL Collar, Chest & Sleeve"
                  className="!border-0 !bg-transparent !ring-0 !shadow-none w-full h-11 px-3.5 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              {/* Row 3: Measurement Table */}
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                      Measurement Table
                    </span>
                    <span className="px-2 py-0.5 rounded-[5px] bg-slate-100 dark:bg-zinc-800 border border-[#E8EAEF] dark:border-zinc-700 text-[11px] font-medium text-slate-600 dark:text-zinc-300 tabular-nums">
                      {headers.length} columns &times; {rows.length} rows
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={addColumn}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-medium text-slate-700 dark:text-zinc-200 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Add Column</span>
                    </button>
                    <button
                      type="button"
                      onClick={addRow}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[5px] border border-indigo-200 dark:border-indigo-800 bg-indigo-50/80 hover:bg-indigo-100/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Size Row</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <div className="inline-block border border-[#E8EAEF] dark:border-zinc-700 rounded-[8px] bg-white dark:bg-zinc-900 overflow-hidden">
                    <table className="w-max text-xs text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/90 dark:bg-zinc-800/70 border-b border-[#E8EAEF] dark:border-zinc-700 divide-x divide-[#E8EAEF] dark:divide-zinc-700">
                          {headers.map((header, colIdx) => (
                            <th key={colIdx} className="p-0 w-[145px] min-w-[145px]">
                              <div className="flex items-center">
                                <input
                                  type="text"
                                  value={header}
                                  onChange={(e) =>
                                    setHeaders((prev) =>
                                      prev.map((h, i) => (i === colIdx ? e.target.value : h))
                                    )
                                  }
                                  className="!border-0 !bg-transparent !ring-0 !shadow-none w-full h-9 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-200 focus:bg-blue-50/40 dark:focus:bg-blue-950/20 focus:outline-none"
                                />
                                {headers.length > 2 && (
                                  <button
                                    type="button"
                                    onClick={() => removeColumn(colIdx)}
                                    className="p-1.5 mr-1 text-slate-400 hover:text-rose-500 rounded-[4px] hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors shrink-0"
                                    title="Remove column"
                                    aria-label="Remove column"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </th>
                          ))}
                          <th className="p-0 w-11 min-w-[44px] text-center text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Del
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 bg-white dark:bg-zinc-900">
                        {rows.map((row, rowIdx) => (
                          <tr
                            key={rowIdx}
                            className="divide-x divide-slate-100 dark:divide-zinc-800 hover:bg-slate-50/60 dark:hover:bg-zinc-800/30 transition-colors"
                          >
                            {headers.map((_, colIdx) => (
                              <td key={colIdx} className="p-0">
                                <input
                                  type="text"
                                  value={row[colIdx] || ""}
                                  onChange={(e) =>
                                    setRows((prev) =>
                                      prev.map((r, rI) =>
                                        rI === rowIdx
                                          ? r.map((c, cI) => (cI === colIdx ? e.target.value : c))
                                          : r
                                      )
                                    )
                                  }
                                  placeholder={colIdx === 0 ? "e.g. XL" : 'e.g. 42 - 44"'}
                                  className={`!border-0 !bg-transparent !ring-0 !shadow-none w-full h-9 px-3 text-xs focus:bg-blue-50/40 dark:focus:bg-blue-950/20 focus:outline-none ${
                                    colIdx === 0
                                      ? "font-semibold text-slate-900 dark:text-zinc-100"
                                      : "text-slate-700 dark:text-zinc-300"
                                  }`}
                                />
                              </td>
                            ))}
                            <td className="p-0 text-center">
                              <button
                                type="button"
                                onClick={() => removeRow(rowIdx)}
                                className="p-1.5 text-slate-400 hover:text-rose-500 rounded-[5px] transition-colors"
                                title="Remove row"
                                aria-label="Remove row"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 border-t border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/95 flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 px-3.5 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>{editingId ? "Update Size Guide" : "Save Size Guide"}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
