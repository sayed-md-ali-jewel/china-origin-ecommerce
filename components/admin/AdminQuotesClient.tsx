"use client";

import { useState } from "react";
import { IBulkQuote } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ModernDatePicker } from "@/components/ui/ModernDatePicker";
import {
  Printer,
  Edit,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import { AdminModal, AdminBadge } from "./ui/AdminUI";

interface AdminQuotesClientProps {
  initialQuotes: IBulkQuote[];
}

export default function AdminQuotesClient({ initialQuotes }: AdminQuotesClientProps) {
  const [quotes, setQuotes] = useState<IBulkQuote[]>(initialQuotes);
  const [editingQuote, setEditingQuote] = useState<IBulkQuote | null>(null);
  const [quotedPriceInput, setQuotedPriceInput] = useState<number>(0);
  const [adminNoteInput, setAdminNoteInput] = useState<string>("");
  const [validUntilInput, setValidUntilInput] = useState<string>("");
  const [statusInput, setStatusInput] = useState<string>("quoted");
  const [isUpdating, setIsUpdating] = useState(false);

  const startEdit = (q: IBulkQuote) => {
    setEditingQuote(q);
    setQuotedPriceInput(q.quotedPrice || 0);
    setAdminNoteInput(q.adminNote || "");
    setStatusInput(q.status === "pending" ? "quoted" : q.status);
    setValidUntilInput(
      q.validUntil ? new Date(q.validUntil).toISOString().split("T")[0] : ""
    );
  };

  const handleSaveQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuote) return;

    setIsUpdating(true);
    try {
      const res = await fetch(`/api/bulk/quotes/${editingQuote._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quotedPrice: quotedPriceInput,
          adminNote: adminNoteInput,
          validUntil: validUntilInput || undefined,
          status: statusInput,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update quotation");

      toast.success("Quote updated & customer notified via email!");
      setQuotes(quotes.map((q) => (q._id === editingQuote._id ? data.quote : q)));
      setEditingQuote(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to save quotation");
    } finally {
      setIsUpdating(false);
    }
  };

  const getQuoteBadgeVariant = (
    status: string
  ): "warning" | "indigo" | "info" | "success" | "danger" | "neutral" => {
    switch (status) {
      case "pending":
        return "warning";
      case "quoted":
        return "indigo";
      case "negotiating":
        return "info";
      case "accepted":
        return "success";
      case "rejected":
        return "danger";
      default:
        return "neutral";
    }
  };

  return (
    <div className="space-y-4">
      {/* Edit Modal */}
      <AdminModal
        open={Boolean(editingQuote)}
        onClose={() => setEditingQuote(null)}
        title={editingQuote ? `Review Quotation #${editingQuote.quoteNumber}` : ""}
        subtitle={
          editingQuote
            ? `Client: ${editingQuote.companyName} (${editingQuote.guestEmail})`
            : undefined
        }
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveQuote} className="space-y-5 py-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Official Total Quoted Price (৳) *
              </label>
              <input
                type="number"
                step="0.01"
                value={quotedPriceInput}
                onChange={(e) => setQuotedPriceInput(parseFloat(e.target.value) || 0)}
                required
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] font-bold text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>

            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Quote Status
              </label>
              <select
                value={statusInput}
                onChange={(e) => setStatusInput(e.target.value)}
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 !rounded-none text-[13px] font-medium text-slate-800 dark:text-zinc-100 focus:!outline-none cursor-pointer"
              >
                <option value="quoted">Quoted (Send Formal Offer)</option>
                <option value="negotiating">Negotiating Terms</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            <div className="sm:col-span-2 relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500 z-10">
                Validity Expiry Date
              </label>
              <ModernDatePicker
                value={validUntilInput}
                onChange={setValidUntilInput}
                presetMode="future"
                placeholder="Select expiry date"
                className="w-full"
                triggerClassName="w-full h-11 !border-0 !ring-0 !rounded-[5px]"
              />
            </div>

            <div className="sm:col-span-2 relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors p-2.5">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Manufacturer Notes for Customer
              </label>
              <textarea
                rows={3}
                value={adminNoteInput}
                onChange={(e) => setAdminNoteInput(e.target.value)}
                placeholder="e.g. Price includes polybag & custom woven tag insertion. Lead time 18 working days..."
                className="w-full pt-1 !bg-transparent !border-0 !ring-0 text-[12.5px] text-slate-800 dark:text-zinc-100 focus:!outline-none resize-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setEditingQuote(null)}
              className="h-9 px-4 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUpdating}
              className="h-9 px-4 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {isUpdating ? "Saving..." : "Save & Notify Client"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Quotes Table */}
      <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead>
            <tr className="bg-slate-50/80 dark:bg-zinc-950/60 border-b border-slate-200 dark:border-zinc-800 text-slate-500 uppercase font-bold tracking-wider text-[10.5px]">
              <th className="py-3 px-4">Quote #</th>
              <th className="py-3 px-3">Company &amp; Client</th>
              <th className="py-3 px-3 text-center">Volume</th>
              <th className="py-3 px-3 text-center">Status</th>
              <th className="py-3 px-3 text-center">Quoted Total</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
            {quotes.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  No commercial quotes submitted yet.
                </td>
              </tr>
            ) : (
              quotes.map((q) => {
                const totalUnits = q.items.reduce((acc, it) => acc + it.quantity, 0);

                return (
                  <tr
                    key={q._id}
                    className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono">
                      <span className="font-bold text-[12.5px] text-indigo-600 dark:text-indigo-400 block">
                        #{q.quoteNumber}
                      </span>
                      <span className="block text-[11px] text-slate-400 mt-0.5">
                        {formatDate(q.createdAt)}
                      </span>
                    </td>

                    <td className="py-3.5 px-3">
                      <p className="font-semibold text-[12.5px] text-slate-900 dark:text-zinc-100">
                        {q.companyName}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {q.guestName || "Procurement Desk"} &bull; {q.guestEmail}
                      </p>
                    </td>

                    <td className="py-3.5 px-3 text-center">
                      <span className="font-bold text-[12.5px] text-slate-900 dark:text-zinc-100 block tabular-nums">
                        {totalUnits} units
                      </span>
                      <span className="block text-[11px] text-slate-400 mt-0.5">
                        {q.items.length} garment lines
                      </span>
                    </td>

                    <td className="py-3.5 px-3 text-center">
                      <AdminBadge
                        variant={getQuoteBadgeVariant(q.status)}
                        dot
                        className="uppercase !rounded-[4px]"
                      >
                        {q.status}
                      </AdminBadge>
                    </td>

                    <td className="py-3.5 px-3 text-center tabular-nums">
                      {q.quotedPrice ? (
                        <span className="font-bold text-[13px] text-slate-900 dark:text-zinc-100">
                          {formatCurrency(q.quotedPrice)}
                        </span>
                      ) : (
                        <span className="text-amber-600 font-semibold">Pending</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(q)}
                          className="h-8 px-3 bg-indigo-600 hover:bg-indigo-700 text-white !rounded-[5px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Edit className="w-3.5 h-3.5" /> Price / Review
                        </button>
                        <a
                          href={`/api/pdf/quote/${q._id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-8 h-8 inline-flex items-center justify-center !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 text-slate-600 dark:text-zinc-300 transition-colors"
                          title="View PDF"
                          aria-label="View PDF"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
