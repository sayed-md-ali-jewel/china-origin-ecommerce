"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { IBulkRequest, BulkRequestStatus } from "@/types";
import { formatDate } from "@/lib/utils";
import {
  Layers,
  Phone,
  Building,
  CheckCircle2,
  Clock,
  ArrowRight,
  Loader2,
  FileCheck,
  Search,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader, AdminBadge } from "./ui/AdminUI";
import { ModernSelect } from "@/components/ui/ModernSelect";

interface Props {
  initialRequests: (IBulkRequest & {
    product: {
      _id: string;
      title: string;
      slug: string;
      images: string[];
      price: number;
      basePrice?: number;
    };
  })[];
}

export default function AdminBulkRequestsClient({ initialRequests }: Props) {
  const [requests, setRequests] = useState(initialRequests);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [convertingId, setConvertingId] = useState<string | null>(null);
  const [savingNotesId, setSavingNotesId] = useState<string | null>(null);

  const filteredRequests = requests.filter((r) => {
    const matchesStatus = filterStatus === "all" || r.status === filterStatus;
    const matchesSearch =
      !search ||
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.phone.toLowerCase().includes(search.toLowerCase()) ||
      (r.company && r.company.toLowerCase().includes(search.toLowerCase())) ||
      (r.product && r.product.title.toLowerCase().includes(search.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  const handleStatusChange = async (id: string, newStatus: BulkRequestStatus) => {
    try {
      const res = await fetch(`/api/bulk/requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status");

      setRequests((prev) =>
        prev.map((r) => (r._id === id ? { ...r, status: newStatus } : r))
      );
      toast.success(`Request status updated to "${newStatus}"`);
    } catch (err: any) {
      toast.error(err.message || "Failed to update status");
    }
  };

  const handleSaveNotes = async (id: string, notes: string) => {
    setSavingNotesId(id);
    try {
      const res = await fetch(`/api/bulk/requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminNotes: notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save notes");

      toast.success("Admin notes saved");
    } catch (err: any) {
      toast.error(err.message || "Failed to save notes");
    } finally {
      setSavingNotesId(null);
    }
  };

  const handleConvertToOrder = async (id: string) => {
    if (!confirm("Are you sure you want to convert this bulk request into a production Order?")) {
      return;
    }

    setConvertingId(id);
    try {
      const res = await fetch(`/api/bulk/requests/${id}/convert`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to convert to order");

      setRequests((prev) =>
        prev.map((r) => (r._id === id ? { ...r, status: "confirmed" } : r))
      );
      toast.success(`Converted to Order #${data.orderNumber}!`);
    } catch (err: any) {
      toast.error(err.message || "Failed to convert to order");
    } finally {
      setConvertingId(null);
    }
  };

  const getStatusVariant = (
    status: BulkRequestStatus
  ): "info" | "warning" | "indigo" | "success" | "danger" | "neutral" => {
    switch (status) {
      case "new":
        return "info";
      case "contacted":
        return "warning";
      case "quoted":
        return "indigo";
      case "confirmed":
        return "success";
      case "rejected":
        return "danger";
      default:
        return "neutral";
    }
  };

  return (
    <div className="space-y-2.5">
      {/* Header */}
      <AdminPageHeader
        title="Bulk & Custom Orders Desk"
        description="Review commercial purchase requests, adjust client statuses, and convert requests to production orders."
      />

      {/* Filter Tabs & Search */}
      <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {["all", "new", "contacted", "quoted", "confirmed", "rejected"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`h-8 px-3 !rounded-[5px] font-semibold uppercase tracking-wider text-[11px] transition-colors border whitespace-nowrap ${
                filterStatus === st
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-zinc-700 hover:bg-slate-100"
              }`}
            >
              {st} ({st === "all" ? requests.length : requests.filter((r) => r.status === st).length})
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client, phone, product..."
            className="w-full h-8 pl-9 pr-3 text-xs font-medium !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {/* Requests List */}
      <div className="space-y-2.5">
        {filteredRequests.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-10 text-center text-slate-400 text-xs">
            No bulk requests found under active filters.
          </div>
        ) : (
          filteredRequests.map((req) => (
            <div
              key={req._id}
              className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-3 space-y-2.5"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pb-2.5 border-b border-slate-100 dark:border-zinc-800">
                <div className="flex items-center gap-3">
                  {req.product?.images?.[0] ? (
                    <div className="relative w-12 h-12 rounded-[5px] overflow-hidden bg-slate-100 shrink-0 border border-slate-200 dark:border-zinc-700">
                      <Image
                        src={req.product.images[0]}
                        alt={req.product.title || "Product"}
                        fill
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-[5px] bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 flex items-center justify-center text-slate-400 shrink-0">
                      <Layers className="w-5 h-5" />
                    </div>
                  )}

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <AdminBadge
                        variant={getStatusVariant(req.status)}
                        dot
                        className="uppercase !rounded-[4px]"
                      >
                        {req.status}
                      </AdminBadge>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {formatDate(req.createdAt)}
                      </span>
                    </div>

                    <h3 className="text-[13.5px] font-bold text-slate-900 dark:text-zinc-100 mt-0.5">
                      {req.product?.title || "Custom Manufacturing Batch"}
                    </h3>

                    <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-slate-500 mt-0.5">
                      <span className="font-semibold text-slate-800 dark:text-zinc-200">
                        {req.name}
                      </span>
                      {req.company && (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Building className="w-3.5 h-3.5 text-slate-400" /> {req.company}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 font-mono text-slate-500">
                        <Phone className="w-3.5 h-3.5 text-slate-400" /> {req.phone}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Status Switcher & Convert */}
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <div className="w-32">
                    <ModernSelect
                      value={req.status}
                      onChange={(val) =>
                        handleStatusChange(req._id, val as BulkRequestStatus)
                      }
                      ariaLabel={`Status for ${req.name}`}
                      triggerClassName="h-8 !rounded-[5px]"
                      options={[
                        { value: "new", label: "New" },
                        { value: "contacted", label: "Contacted" },
                        { value: "quoted", label: "Quoted" },
                        { value: "confirmed", label: "Confirmed" },
                        { value: "rejected", label: "Rejected" },
                      ]}
                    />
                  </div>

                  {req.status !== "confirmed" ? (
                    <button
                      type="button"
                      onClick={() => handleConvertToOrder(req._id)}
                      disabled={convertingId === req._id}
                      className="h-8 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold !rounded-[5px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
                    >
                      {convertingId === req._id ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Converting...
                        </>
                      ) : (
                        <>
                          <FileCheck className="w-3.5 h-3.5" /> Convert to Order
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="h-8 px-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold !rounded-[5px] inline-flex items-center gap-1.5 whitespace-nowrap">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Order Created
                    </span>
                  )}
                </div>
              </div>

              {/* Message & Admin Notes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs items-stretch">
                <div className="bg-slate-50/70 dark:bg-zinc-800/40 p-2.5 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-700/60 flex flex-col justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                      Client Requirements / Message
                    </span>
                    <p className="text-[12px] text-slate-700 dark:text-zinc-300 leading-snug">
                      {req.message || "No custom specification message provided."}
                    </p>
                  </div>
                  <div className="pt-1.5 border-t border-slate-200/60 dark:border-zinc-700/60 flex items-center justify-between text-[11.5px]">
                    <span className="text-slate-500">
                      Target Quantity:{" "}
                      <strong className="font-mono text-slate-900 dark:text-zinc-100">
                        {req.estimatedQty} pcs
                      </strong>
                    </span>
                    {req.product && (
                      <Link
                        href={`/products/${req.product.slug}`}
                        target="_blank"
                        className="text-indigo-600 hover:underline font-semibold inline-flex items-center gap-1"
                      >
                        View Product <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                </div>

                {/* Admin Notes */}
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors p-2.5 flex flex-col">
                  <div className="flex items-center justify-between">
                    <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                      Internal Operations Notes
                    </label>
                    {savingNotesId === req._id && (
                      <span className="ml-auto text-[10.5px] text-indigo-600 font-medium">
                        Saving...
                      </span>
                    )}
                  </div>
                  <textarea
                    defaultValue={req.adminNotes || ""}
                    rows={2}
                    onBlur={(e) => handleSaveNotes(req._id, e.target.value)}
                    placeholder="Add internal notes (quoted price, fabric supplier, shipping timeline)..."
                    className="w-full flex-1 pt-0.5 !bg-transparent !border-0 !ring-0 text-[12px] text-slate-800 dark:text-zinc-100 focus:!outline-none resize-none"
                  />
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
