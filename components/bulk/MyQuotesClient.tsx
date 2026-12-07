"use client";

import { useState } from "react";
import { IBulkQuote } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import QuoteStatusBadge from "./QuoteStatusBadge";
import {
  FileSpreadsheet,
  Printer,
  CheckCircle,
  MessageSquare,
  XCircle,
  ArrowRight,
  Loader2,
  Calendar,
  Layers,
} from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface MyQuotesClientProps {
  initialQuotes: IBulkQuote[];
}

export default function MyQuotesClient({ initialQuotes }: MyQuotesClientProps) {
  const router = useRouter();
  const [quotes, setQuotes] = useState<IBulkQuote[]>(initialQuotes);
  const [activeActionQuote, setActiveActionQuote] = useState<IBulkQuote | null>(null);
  const [negotiationNote, setNegotiationNote] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const handleUpdateQuote = async (
    quoteId: string,
    action: "accept" | "negotiate" | "reject",
    clientFeedback?: string
  ) => {
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/bulk/quotes/${quoteId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, clientFeedback }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update quotation");

      toast.success(data.message);
      setQuotes(quotes.map((q) => (q._id === quoteId ? data.quote : q)));
      setActiveActionQuote(null);
      setNegotiationNote("");
    } catch (err: any) {
      toast.error(err.message || "Failed to update quote");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConvertToOrder = async (quoteId: string) => {
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/bulk/quotes/${quoteId}/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentMethod: "bank_transfer", payAdvanceOnly: true }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to convert quote into order");

      toast.success("Quote successfully converted to bulk production order!");
      router.push(`/order-confirmation/${data.orderId}`);
    } catch (err: any) {
      toast.error(err.message || "Conversion failed");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {quotes.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mx-auto text-zinc-400">
            <FileSpreadsheet className="w-8 h-8" />
          </div>
          <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
            No Bulk Quotations Found
          </p>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
            Build custom production runs in our Bulk Matrix Sheet or upload a purchase spreadsheet to receive official commercial pricing.
          </p>
          <Link
            href="/bulk-order"
            className="inline-block px-6 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded text-xs font-bold uppercase tracking-wider transition"
          >
            Launch Bulk RFQ
          </Link>
        </div>
      ) : (
        quotes.map((quote) => {
          const totalUnits = quote.items.reduce((acc, it) => acc + it.quantity, 0);

          return (
            <div
              key={quote._id}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm space-y-6"
            >
              <div className="flex flex-col sm:flex-row justify-between sm:items-center pb-4 border-b border-zinc-100 dark:border-zinc-800 gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-base text-zinc-900 dark:text-zinc-100">
                      #{quote.quoteNumber}
                    </span>
                    <QuoteStatusBadge status={quote.status} />
                    {quote.convertedToOrder && (
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded">
                        Order Placed
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">
                    Company: <strong>{quote.companyName}</strong> &bull; Requested on{" "}
                    {formatDate(quote.createdAt)}
                    {quote.validUntil && (
                      <> &bull; Valid Until: {formatDate(quote.validUntil)}</>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <a
                    href={`/api/pdf/quote/${quote._id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded text-xs font-semibold uppercase tracking-wider transition text-zinc-700 dark:text-zinc-300"
                  >
                    <Printer className="w-3.5 h-3.5" /> Quote PDF
                  </a>

                  {/* Convert to order button if accepted & not yet converted */}
                  {quote.status === "accepted" && !quote.convertedToOrder && (
                    <button
                      onClick={() => handleConvertToOrder(quote._id)}
                      disabled={isProcessing}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-bold uppercase tracking-wider transition shadow-sm"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Convert to Order
                    </button>
                  )}
                </div>
              </div>

              {/* Items grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {quote.items.map((it, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-lg flex justify-between items-center"
                  >
                    <div>
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100 line-clamp-1">
                        {it.title || "Bulk Fashion Model"}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {it.quantity} pcs &bull; Size {it.size} &bull; {it.color}
                      </p>
                    </div>
                    {it.unitPrice ? (
                      <span className="font-bold">
                        {formatCurrency(it.unitPrice * it.quantity)}
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>

              {/* Manufacturer note or feedback */}
              {quote.adminNote && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-lg text-xs text-amber-950 dark:text-amber-200">
                  <strong>Manufacturer Notes:</strong> {quote.adminNote}
                </div>
              )}

              {quote.clientFeedback && (
                <div className="p-3 bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/60 rounded-lg text-xs text-purple-950 dark:text-purple-200">
                  <strong>Client Revision Request:</strong> {quote.clientFeedback}
                </div>
              )}

              {/* Status and Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-t border-zinc-100 dark:border-zinc-800">
                <div className="flex items-baseline gap-4">
                  <span className="text-xs text-zinc-500 font-semibold">
                    Total: {totalUnits} pieces
                  </span>
                  {quote.quotedPrice ? (
                    <span className="text-xl font-extrabold text-amber-700 dark:text-amber-400">
                      Quoted Total: {formatCurrency(quote.quotedPrice)}
                    </span>
                  ) : (
                    <span className="text-xs italic text-zinc-400">
                      Awaiting formal commercial quote pricing
                    </span>
                  )}
                </div>

                {/* Client Quote Actions: Accept / Negotiate / Reject */}
                {quote.status === "quoted" && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleUpdateQuote(quote._id, "accept")}
                      disabled={isProcessing}
                      className="px-3.5 py-1.5 bg-green-600 hover:bg-green-500 text-white rounded text-xs font-bold uppercase tracking-wider transition"
                    >
                      Accept Quote
                    </button>
                    <button
                      onClick={() => setActiveActionQuote(quote)}
                      disabled={isProcessing}
                      className="px-3.5 py-1.5 border border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 rounded text-xs font-bold uppercase tracking-wider transition"
                    >
                      Negotiate
                    </button>
                    <button
                      onClick={() => handleUpdateQuote(quote._id, "reject")}
                      disabled={isProcessing}
                      className="px-3.5 py-1.5 text-zinc-400 hover:text-red-500 text-xs font-semibold uppercase tracking-wider transition"
                    >
                      Decline
                    </button>
                  </div>
                )}
              </div>

              {/* Negotiation Modal / Panel */}
              {activeActionQuote?._id === quote._id && (
                <div className="p-4 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 rounded-lg space-y-3">
                  <h4 className="text-xs font-bold uppercase text-purple-900 dark:text-purple-200">
                    Submit Price Negotiation / Counter-Offer Notes
                  </h4>
                  <textarea
                    rows={2}
                    value={negotiationNote}
                    onChange={(e) => setNegotiationNote(e.target.value)}
                    placeholder="e.g. Could we reach $18.50/pc if we increase the run to 250 units?"
                    className="w-full p-2 text-xs bg-white dark:bg-zinc-800 border border-purple-300 dark:border-purple-700 rounded-md"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveActionQuote(null)}
                      className="px-3 py-1.5 text-xs text-zinc-500"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateQuote(quote._id, "negotiate", negotiationNote)
                      }
                      disabled={isProcessing}
                      className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded text-xs font-bold uppercase"
                    >
                      Send To Manufacturer
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

