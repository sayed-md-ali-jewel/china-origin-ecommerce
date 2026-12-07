"use client";

import Link from "next/link";
import { Fragment, useState, useEffect, useMemo, useRef } from "react";
import { ModernDatePicker } from "@/components/ui/ModernDatePicker";
import { ModernSelect } from "@/components/ui/ModernSelect";
import {
  Wallet,
  Download,
  Printer,
  Plus,
  Search,
  Loader2,
  FileText,
  BookOpen,
  Pencil,
  Trash2,
  Building2,
  Phone,
  Mail,
  ArrowLeft,
  TrendingUp,
  RotateCcw,
  AlertCircle,
  ShoppingBag,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatDate } from "@/lib/utils";
import { exportToExcel, exportToPDF } from "@/lib/exportUtils";
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminIconButton,
  AdminModal,
  AdminStatCard,
  AdminTableWrapper,
  AdminTabs,
} from "./ui/AdminUI";
import ConfirmDialog from "./ui/ConfirmDialog";

export default function AdminWholesaleLedgerClient() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [ledger, setLedger] = useState<any[]>([]);
  const [totals, setTotals] = useState<any>({
    totalWholesaleSales: 0,
    totalCollected: 0,
    totalOutstandingReceivables: 0,
    totalReturns: 0,
  });
  const [loading, setLoading] = useState(true);
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"customers" | "ledger">("customers");
  const [customerSubTab, setCustomerSubTab] = useState<"transactions" | "orders">(
    "transactions"
  );
  const [expandedLedgerCustomerId, setExpandedLedgerCustomerId] = useState<string | null>(
    null
  );
  const hasAutoOpenedAccordion = useRef(false);

  const toggleLedgerCustomer = (customerId: string) => {
    setExpandedLedgerCustomerId((prev) => (prev === customerId ? null : customerId));
  };

  // Ledger Filters
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState("all");
  const [ledgerStartDate, setLedgerStartDate] = useState("");
  const [ledgerEndDate, setLedgerEndDate] = useState("");

  // Payment Modal State
  const [paymentModalCustomer, setPaymentModalCustomer] = useState<any | null>(null);
  const [entryType, setEntryType] = useState<"payment" | "opening_balance" | "adjustment">("payment");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("bank_transfer");
  const [orderId, setOrderId] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [isSaving, setIsSaving] = useState(false);

  // Add / Edit Customer Modal
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<any | null>(null);
  const [cName, setCName] = useState("");
  const [cEmail, setCEmail] = useState("");
  const [cPhone, setCPhone] = useState("");
  const [cBusinessName, setCBusinessName] = useState("");
  const [cTaxId, setCTaxId] = useState("");
  const [cDiscount, setCDiscount] = useState<number>(10);
  const [cOpeningBalance, setCOpeningBalance] = useState<number>(0);
  const [isSavingCustomer, setIsSavingCustomer] = useState(false);

  // Delete Confirm
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/wholesale-ledger");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load ledger");
      setCustomers(data.customers || []);
      setLedger(data.ledger || []);
      setTotals(data.totals || {});
      if (selectedCustomer) {
        const refreshed = (data.customers || []).find(
          (c: any) => c._id === selectedCustomer._id
        );
        if (refreshed) setSelectedCustomer(refreshed);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to load wholesale ledger");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) ||
        c.businessName?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.phone?.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const filteredLedger = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ledger.filter((l) => {
      if (selectedCustomer && l.customer !== selectedCustomer._id) return false;
      if (ledgerTypeFilter !== "all" && l.type !== ledgerTypeFilter) return false;
      if (q) {
        const hay = [
          l.businessName,
          l.customerName,
          l.invoiceNumber,
          l.receiptNumber,
          l.reference,
          l.notes,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      const d = new Date(l.paymentDate || l.createdAt);
      if (ledgerStartDate && d < new Date(ledgerStartDate)) return false;
      if (ledgerEndDate) {
        const end = new Date(ledgerEndDate);
        end.setHours(23, 59, 59, 999);
        if (d > end) return false;
      }
      return true;
    });
  }, [ledger, selectedCustomer, ledgerTypeFilter, ledgerStartDate, ledgerEndDate, search]);

  // Consolidate Order Purchase + matching Payment(s) on the same Invoice into 1 clear row
  const consolidatedLedger = useMemo(() => {
    const rows: any[] = [];
    const invoiceIndexMap = new Map<string, number>();

    for (const e of filteredLedger) {
      const invMatch = e.notes?.match(/INV-[A-Z0-9-]+/i)?.[0];
      const invNo = e.invoiceNumber || invMatch || "";
      const groupKey = invNo ? `${e.customer}::${invNo}` : "";

      if (groupKey && invoiceIndexMap.has(groupKey)) {
        const idx = invoiceIndexMap.get(groupKey)!;
        const existing = rows[idx];
        existing.billed += Number(e.debit || 0);
        existing.paid += Number(e.credit || 0);
        if (e.receiptNumber && !existing.receiptNumbers.includes(e.receiptNumber)) {
          existing.receiptNumbers.push(e.receiptNumber);
        }
        if (e.type === "payment" && !existing.paymentEntry) {
          existing.paymentEntry = e;
          existing.paymentMethod = e.paymentMethod || existing.paymentMethod;
        }
        if (e.type === "purchase") {
          existing.hasPurchase = true;
        }
        // Keep the latest balanceAfter (first item in descending order)
      } else {
        const item = {
          _id: e._id,
          customer: e.customer,
          customerName: e.businessName || e.customerName,
          date: e.paymentDate || e.createdAt,
          type: e.type,
          hasPurchase: e.type === "purchase",
          invoiceNumber: invNo,
          receiptNumbers: e.receiptNumber ? [e.receiptNumber] : [],
          reference: e.reference || "",
          paymentMethod: e.paymentMethod || "",
          notes: e.notes || "",
          billed: Number(e.debit || 0),
          paid: Number(e.credit || 0),
          balanceAfter: Number(e.balanceAfter || 0),
          paymentEntry: e.type === "payment" ? e : null,
        };
        if (groupKey) {
          invoiceIndexMap.set(groupKey, rows.length);
        }
        rows.push(item);
      }
    }

    return rows;
  }, [filteredLedger]);

  // Group consolidated ledger rows by Customer for the Accordion view
  const groupedLedgerByCustomer = useMemo(() => {
    const map = new Map<string, any>();
    for (const row of consolidatedLedger) {
      const cid = String(row.customer || row.customerName);
      if (!map.has(cid)) {
        const custObj = customers.find((c) => String(c._id) === cid);
        map.set(cid, {
          customerId: cid,
          customerName: row.customerName,
          contactName: custObj?.name || "",
          totalBilled: 0,
          totalPaid: 0,
          currentDue: custObj?.currentDue ?? row.balanceAfter ?? 0,
          customerObj: custObj || null,
          rows: [],
        });
      }
      const grp = map.get(cid)!;
      grp.totalBilled += Number(row.billed || 0);
      grp.totalPaid += Number(row.paid || 0);
      grp.rows.push(row);
    }
    return Array.from(map.values());
  }, [consolidatedLedger, customers]);

  useEffect(() => {
    if (groupedLedgerByCustomer.length > 0 && !hasAutoOpenedAccordion.current) {
      hasAutoOpenedAccordion.current = true;
      setExpandedLedgerCustomerId(groupedLedgerByCustomer[0].customerId);
    }
  }, [groupedLedgerByCustomer]);

  const openAddCustomer = () => {
    setEditingCustomer(null);
    setCName("");
    setCEmail("");
    setCPhone("");
    setCBusinessName("");
    setCTaxId("");
    setCDiscount(10);
    setCOpeningBalance(0);
    setCustomerModalOpen(true);
  };

  const openEditCustomer = (c: any) => {
    setEditingCustomer(c);
    setCName(c.name || "");
    setCEmail(c.email || "");
    setCPhone(c.phone || "");
    setCBusinessName(c.businessName || "");
    setCTaxId(c.taxId || "");
    setCDiscount(c.customDiscount || 0);
    setCOpeningBalance(0);
    setCustomerModalOpen(true);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingCustomer(true);
    try {
      if (editingCustomer) {
        const res = await fetch(`/api/wholesale/users/${editingCustomer._id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: cName,
            email: cEmail,
            phone: cPhone,
            businessName: cBusinessName,
            taxId: cTaxId,
            customDiscount: cDiscount,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Update failed");
        toast.success("Wholesale customer updated");
      } else {
        const res = await fetch("/api/wholesale/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: cName,
            email: cEmail,
            phone: cPhone,
            businessName: cBusinessName,
            taxId: cTaxId,
            customDiscount: cDiscount,
            openingBalance: cOpeningBalance,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Creation failed");
        toast.success("Wholesale customer added");
      }
      setCustomerModalOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Failed to save customer");
    } finally {
      setIsSavingCustomer(false);
    }
  };

  const handleDeleteClick = (c: any) => {
    if (c.currentDue > 0) {
      toast.error(
        `Cannot delete ${c.businessName || c.name}: outstanding due balance of ${formatCurrency(
          c.currentDue
        )} must be cleared first.`
      );
      return;
    }
    setDeleteTarget(c);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/wholesale/users/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      toast.success("Wholesale customer deleted");
      if (selectedCustomer?._id === deleteTarget._id) {
        setSelectedCustomer(null);
        setActiveTab("customers");
      }
      setDeleteTarget(null);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Delete failed");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleRecordEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalCustomer) return;
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/wholesale-ledger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: paymentModalCustomer._id,
          type: entryType,
          amount: Number(amount),
          paymentMethod,
          orderId: orderId || undefined,
          reference,
          notes,
          paymentDate,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record payment");

      toast.success(
        entryType === "payment"
          ? `Payment recorded! Receipt: ${data.receiptNumber}`
          : "Ledger entry recorded"
      );
      setPaymentModalCustomer(null);
      setAmount("");
      setReference("");
      setNotes("");
      setOrderId("");
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Error recording payment");
    } finally {
      setIsSaving(false);
    }
  };

  const printPaymentReceipt = (entry: any) => {
    exportToPDF({
      title: `Payment Receipt — ${entry.receiptNumber || entry._id}`,
      subtitle: `Customer: ${entry.businessName || entry.customerName}`,
      summary: [
        { label: "Amount Paid", value: formatCurrency(entry.credit || entry.debit) },
        { label: "Method", value: String(entry.paymentMethod || "").toUpperCase() },
        { label: "Date", value: formatDate(entry.paymentDate || entry.createdAt) },
        { label: "Remaining Balance", value: formatCurrency(entry.balanceAfter) },
      ],
      headers: ["Receipt #", "Type", "Invoice #", "Reference", "Credit", "Balance After"],
      rows: [
        [
          entry.receiptNumber || "-",
          entry.type,
          entry.invoiceNumber || "-",
          entry.reference || "-",
          formatCurrency(entry.credit || 0),
          formatCurrency(entry.balanceAfter || 0),
        ],
      ],
    });
  };

  const exportCustomerStatementPDF = (cust?: any) => {
    const entries = cust ? ledger.filter((l) => l.customer === cust._id) : filteredLedger;
    exportToPDF({
      title: cust
        ? `Customer Ledger Statement — ${cust.businessName || cust.name}`
        : "Wholesale Accounts & Receivables Report",
      subtitle: cust ? `Email: ${cust.email} | Phone: ${cust.phone || "-"}` : "All Wholesale Partners",
      summary: cust
        ? [
            { label: "Total Purchase", value: formatCurrency(cust.totalPurchase) },
            { label: "Total Paid", value: formatCurrency(cust.totalPaid) },
            { label: "Returns", value: formatCurrency(cust.totalReturns) },
            { label: "Current Due", value: formatCurrency(cust.currentDue) },
          ]
        : [
            { label: "Total Wholesale Sales", value: formatCurrency(totals.totalWholesaleSales || 0) },
            { label: "Total Collected", value: formatCurrency(totals.totalCollected || 0) },
            {
              label: "Outstanding Receivables",
              value: formatCurrency(totals.totalOutstandingReceivables || 0),
            },
          ],
      headers: ["Date", "Customer", "Type", "Invoice / Ref", "Method", "Debit (+)", "Credit (-)", "Balance"],
      rows: entries.map((e) => [
        formatDate(e.paymentDate || e.createdAt),
        e.businessName || e.customerName,
        e.type,
        e.receiptNumber || e.invoiceNumber || e.reference || "-",
        e.paymentMethod || "-",
        formatCurrency(e.debit || 0),
        formatCurrency(e.credit || 0),
        formatCurrency(e.balanceAfter || 0),
      ]),
    });
  };

  const formatMethodLabel = (method?: string) => {
    if (!method) return "—";
    const map: Record<string, string> = {
      bank_transfer: "Bank Transfer",
      cash: "Cash",
      card: "Card",
      bkash: "bKash",
      nagad: "Nagad",
      sslcommerz: "SSLCommerz",
      stripe: "Stripe",
      cod: "Cash on Delivery",
    };
    return map[method] || method.replace(/_/g, " ").toUpperCase();
  };

  const formatEntryTypeLabel = (type?: string) => {
    const map: Record<string, string> = {
      payment: "Payment Received",
      purchase: "Order Purchase",
      return: "Order Return",
      opening_balance: "Opening Due",
      adjustment: "Adjustment",
    };
    return map[type || ""] || (type || "").replace(/_/g, " ");
  };

  return (
    <div className="space-y-2.5">
      {/* KPI Cards (hidden when viewing a single customer's ledger) */}
      {!(activeTab === "ledger" && selectedCustomer) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <AdminStatCard
            label="Total Wholesale Sales"
            value={formatCurrency(totals.totalWholesaleSales || 0)}
            subtext={`${customers.length} partner accounts`}
            icon={<TrendingUp className="w-4 h-4" />}
            tone="indigo"
          />
          <AdminStatCard
            label="Total Payment Collected"
            value={formatCurrency(totals.totalCollected || 0)}
            subtext="Verified receipts & advances"
            icon={<Wallet className="w-4 h-4" />}
            tone="emerald"
          />
          <AdminStatCard
            label="Outstanding Receivables (Due)"
            value={formatCurrency(totals.totalOutstandingReceivables || 0)}
            subtext="Open partner balances"
            icon={<AlertCircle className="w-4 h-4" />}
            tone="rose"
          />
          <AdminStatCard
            label="Returns & Adjustments"
            value={formatCurrency(totals.totalReturns || 0)}
            subtext="Credit memos & adjustments"
            icon={<RotateCcw className="w-4 h-4" />}
            tone="amber"
          />
        </div>
      )}

      {/* Top View Tabs & Primary Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1.5 bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] p-1.5">
          {[
            {
              id: "customers" as const,
              label: "Customers",
              count: customers.length,
              icon: <Building2 className="w-3.5 h-3.5 shrink-0" />,
            },
            {
              id: "ledger" as const,
              label: "Detailed Ledger",
              count: consolidatedLedger.length,
              icon: <BookOpen className="w-3.5 h-3.5 shrink-0" />,
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                if (t.id === "customers") setSelectedCustomer(null);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 !rounded-[5px] text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === t.id
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold tabular-nums ${
                  activeTab === t.id
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300"
                }`}
              >
                {t.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openAddCustomer}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Customer
          </button>
          <button
            type="button"
            onClick={() => exportCustomerStatementPDF(selectedCustomer || undefined)}
            title="Download PDF Statement"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> PDF
          </button>
          <button
            type="button"
            onClick={() =>
              exportToExcel(
                filteredCustomers.map((c) => ({
                  Business: c.businessName,
                  Contact: c.name,
                  Email: c.email,
                  Phone: c.phone,
                  TotalPurchase: c.totalPurchase,
                  TotalPaid: c.totalPaid,
                  Returns: c.totalReturns,
                  PreviousBalance: c.previousBalance,
                  CurrentDue: c.currentDue,
                })),
                "wholesale-customer-dues"
              )
            }
            title="Export Excel"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> Excel
          </button>
        </div>
      </div>

      {/* Search Toolbar (Customers tab or All Ledgers overview) */}
      {(activeTab === "customers" || !selectedCustomer) && (
        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] p-2.5">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search business name, contact, email, or phone..."
                className="w-full h-9 pl-9 pr-3 text-xs !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 focus:outline-none focus:border-blue-600"
              />
            </div>

            {activeTab === "ledger" && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="w-48">
                  <ModernSelect
                    value={ledgerTypeFilter}
                    onChange={setLedgerTypeFilter}
                    triggerClassName="h-9 !rounded-[5px]"
                    options={[
                      { value: "all", label: "All Transaction Types" },
                      { value: "purchase", label: "Purchases (Debit)" },
                      { value: "payment", label: "Payments (Credit)" },
                      { value: "return", label: "Returns (Credit)" },
                      { value: "opening_balance", label: "Opening Balance" },
                      { value: "adjustment", label: "Adjustments" },
                    ]}
                  />
                </div>
                <ModernDatePicker
                  value={ledgerStartDate}
                  onChange={setLedgerStartDate}
                  presetMode="past"
                  placeholder="From date"
                  triggerClassName="h-9 !rounded-[5px]"
                />
                <span className="text-xs text-slate-400">to</span>
                <ModernDatePicker
                  value={ledgerEndDate}
                  onChange={setLedgerEndDate}
                  presetMode="past"
                  placeholder="To date"
                  align="right"
                  triggerClassName="h-9 !rounded-[5px]"
                />
                {(ledgerTypeFilter !== "all" || ledgerStartDate || ledgerEndDate) && (
                  <button
                    type="button"
                    onClick={() => {
                      setLedgerTypeFilter("all");
                      setLedgerStartDate("");
                      setLedgerEndDate("");
                    }}
                    className="h-9 px-3 !rounded-[5px] border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600"
                  >
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "customers" ? (
        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-zinc-950/60 border-b border-slate-200 dark:border-zinc-800 text-slate-500 uppercase font-bold tracking-wider text-[10.5px]">
                  <th className="py-3 px-4">Customer / Business</th>
                  <th className="py-3 px-3">Contact</th>
                  <th className="py-3 px-3 text-center">Prev. Balance</th>
                  <th className="py-3 px-3 text-center">Total Purchase</th>
                  <th className="py-3 px-3 text-center">Total Paid</th>
                  <th className="py-3 px-3 text-center">Returns</th>
                  <th className="py-3 px-3 text-center">Current Due</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400">
                      Loading wholesale accounts...
                    </td>
                  </tr>
                ) : filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400">
                      No wholesale customers found.
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((c) => (
                    <tr
                      key={c._id}
                      className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[12.5px] text-slate-900 dark:text-zinc-100">
                          {c.businessName}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {c.name} {c.taxId ? `• ${c.taxId}` : ""}
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="text-slate-700 dark:text-zinc-200">{c.email}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{c.phone || "-"}</div>
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono tabular-nums text-slate-600">
                        {formatCurrency(c.previousBalance)}
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                        {formatCurrency(c.totalPurchase)}
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono text-emerald-600 font-semibold tabular-nums">
                        {formatCurrency(c.totalPaid)}
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono text-slate-500 tabular-nums">
                        {formatCurrency(c.totalReturns)}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <AdminBadge variant={c.currentDue > 0 ? "danger" : "success"} dot>
                          {formatCurrency(c.currentDue)}
                        </AdminBadge>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentModalCustomer(c);
                              setEntryType("payment");
                              setAmount(c.currentDue > 0 ? String(c.currentDue) : "");
                            }}
                            title="Record Payment"
                            className="h-8 px-2.5 inline-flex items-center gap-1 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-[11.5px] font-semibold transition-colors"
                          >
                            <Wallet className="w-3.5 h-3.5" />
                            <span>Pay</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCustomer(c);
                              setActiveTab("ledger");
                            }}
                            title="View Detailed Ledger"
                            className="h-8 px-2.5 inline-flex items-center gap-1 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 text-slate-700 dark:text-zinc-200 text-[11.5px] font-semibold transition-colors"
                          >
                            <BookOpen className="w-3.5 h-3.5 text-slate-500" />
                            <span>Ledger</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => exportCustomerStatementPDF(c)}
                            title="Download PDF Statement"
                            aria-label="Download PDF Statement"
                            className="w-8 h-8 inline-flex items-center justify-center !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 text-slate-600 dark:text-zinc-300 transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditCustomer(c)}
                            title="Edit Customer"
                            aria-label="Edit Customer"
                            className="w-8 h-8 inline-flex items-center justify-center !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 text-indigo-600 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteClick(c)}
                            title={
                              c.currentDue > 0
                                ? `Cannot delete: Due balance ${formatCurrency(c.currentDue)}`
                                : "Delete Customer"
                            }
                            aria-label="Delete Customer"
                            className={`w-8 h-8 inline-flex items-center justify-center !rounded-[5px] border transition-colors ${
                              c.currentDue > 0
                                ? "border-slate-200 text-slate-300 cursor-not-allowed bg-slate-50"
                                : "border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Detailed Modern Ledger View */
        <div className="space-y-2.5">
          {/* Selected Customer Profile & Financial Summary Banner */}
          {selectedCustomer && (
            <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-3 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-zinc-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-[5px] bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[14px] font-bold text-slate-900 dark:text-zinc-50">
                        {selectedCustomer.businessName}
                      </h3>
                      <AdminBadge variant="indigo" className="!rounded-[4px]">
                        {selectedCustomer.customDiscount || 0}% Discount
                      </AdminBadge>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-slate-500 mt-0.5">
                      <span>{selectedCustomer.name}</span>
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3 h-3" /> {selectedCustomer.email}
                      </span>
                      {selectedCustomer.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {selectedCustomer.phone}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCustomer(null)}
                    className="inline-flex items-center gap-1.5 h-8 px-3 !rounded-[4px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> All Ledgers
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentModalCustomer(selectedCustomer);
                      setEntryType("payment");
                      setAmount(
                        selectedCustomer.currentDue > 0
                          ? String(selectedCustomer.currentDue)
                          : ""
                      );
                    }}
                    className="inline-flex items-center gap-1.5 h-8 px-3 !rounded-[4px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                  >
                    <Wallet className="w-3.5 h-3.5" /> Record Payment
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                <div className="px-3 py-2 rounded-[5px] bg-slate-50/70 dark:bg-zinc-800/40 border border-[#E8EAEF] dark:border-zinc-800">
                  <span className="text-[10.5px] text-slate-400 block">Prev. Balance</span>
                  <span className="font-bold font-mono text-[13px] mt-0.5 block">
                    {formatCurrency(selectedCustomer.previousBalance)}
                  </span>
                </div>
                <div className="px-3 py-2 rounded-[5px] bg-slate-50/70 dark:bg-zinc-800/40 border border-[#E8EAEF] dark:border-zinc-800">
                  <span className="text-[10.5px] text-slate-400 block">Total Purchases</span>
                  <span className="font-bold font-mono text-[13px] mt-0.5 block">
                    {formatCurrency(selectedCustomer.totalPurchase)}
                  </span>
                </div>
                <div className="px-3 py-2 rounded-[5px] bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50">
                  <span className="text-[10.5px] text-emerald-700 block">Total Paid</span>
                  <span className="font-bold font-mono text-[13px] text-emerald-700 mt-0.5 block">
                    {formatCurrency(selectedCustomer.totalPaid)}
                  </span>
                </div>
                <div className="px-3 py-2 rounded-[5px] bg-slate-50/70 dark:bg-zinc-800/40 border border-[#E8EAEF] dark:border-zinc-800">
                  <span className="text-[10.5px] text-slate-400 block">Returns</span>
                  <span className="font-bold font-mono text-[13px] mt-0.5 block">
                    {formatCurrency(selectedCustomer.totalReturns)}
                  </span>
                </div>
                <div className="px-3 py-2 rounded-[5px] bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/50">
                  <span className="text-[10.5px] text-rose-700 block">Outstanding Due</span>
                  <span className="font-bold font-mono text-[13px] text-rose-700 mt-0.5 block">
                    {formatCurrency(selectedCustomer.currentDue)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Unified Ledger / Purchase History Card */}
          <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] overflow-hidden">
            {/* Compact Header Bar with Sub-tabs & Inline Filters */}
            <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2.5 bg-slate-50/40 dark:bg-zinc-950/40">
              {selectedCustomer && selectedCustomer.orders?.length > 0 ? (
                <div className="inline-flex flex-wrap items-center gap-1 bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[8px] p-1">
                  {[
                    {
                      id: "transactions" as const,
                      label: "Ledger Transactions",
                      count: consolidatedLedger.length,
                      icon: <BookOpen className="w-3.5 h-3.5" />,
                    },
                    {
                      id: "orders" as const,
                      label: "Purchase & Invoice History",
                      count: selectedCustomer.orders.length,
                      icon: <ShoppingBag className="w-3.5 h-3.5" />,
                    },
                  ].map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setCustomerSubTab(st.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 !rounded-[5px] text-xs font-semibold transition-colors ${
                        customerSubTab === st.id
                          ? "bg-indigo-600 text-white"
                          : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {st.icon}
                      <span>{st.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold ${
                          customerSubTab === st.id
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {st.count}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-bold text-slate-800 dark:text-zinc-200">
                    Ledger Transactions
                  </span>
                  <span className="px-2 py-0.5 rounded-[4px] bg-slate-100 text-[10.5px] font-bold text-slate-600">
                    {consolidatedLedger.length} entries
                  </span>
                </div>
              )}

              {selectedCustomer && (!selectedCustomer.orders?.length || customerSubTab === "transactions") && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="w-44">
                    <ModernSelect
                      value={ledgerTypeFilter}
                      onChange={setLedgerTypeFilter}
                      triggerClassName="h-8 !rounded-[5px]"
                      options={[
                        { value: "all", label: "All Types" },
                        { value: "purchase", label: "Purchases (+)" },
                        { value: "payment", label: "Payments (-)" },
                        { value: "return", label: "Returns (-)" },
                        { value: "opening_balance", label: "Opening Balance" },
                        { value: "adjustment", label: "Adjustments" },
                      ]}
                    />
                  </div>
                  <ModernDatePicker
                    value={ledgerStartDate}
                    onChange={setLedgerStartDate}
                    presetMode="past"
                    placeholder="From"
                    triggerClassName="h-8 !rounded-[5px]"
                  />
                  <ModernDatePicker
                    value={ledgerEndDate}
                    onChange={setLedgerEndDate}
                    presetMode="past"
                    placeholder="To"
                    align="right"
                    triggerClassName="h-8 !rounded-[5px]"
                  />
                  {(ledgerTypeFilter !== "all" || ledgerStartDate || ledgerEndDate) && (
                    <button
                      type="button"
                      onClick={() => {
                        setLedgerTypeFilter("all");
                        setLedgerStartDate("");
                        setLedgerEndDate("");
                      }}
                      className="h-8 px-2.5 !rounded-[5px] border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-600"
                    >
                      Clear
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Transactions Table (Accordion by Customer when viewing All Ledgers, flat when customer selected) */}
            {(!selectedCustomer || customerSubTab === "transactions") ? (
              !selectedCustomer ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="bg-slate-50/80 dark:bg-zinc-950/60 border-b border-slate-200 dark:border-zinc-800 text-slate-500 uppercase font-bold tracking-wider text-[10.5px]">
                        <th className="py-3 px-4 w-10"></th>
                        <th className="py-3 px-3">Customer / Business</th>
                        <th className="py-3 px-3 text-center">Entries</th>
                        <th className="py-3 px-3 text-center">Total Billed (+)</th>
                        <th className="py-3 px-3 text-center">Total Paid (-)</th>
                        <th className="py-3 px-3 text-center">Current Due</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                      {groupedLedgerByCustomer.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-400">
                            No ledger transactions found for this selection.
                          </td>
                        </tr>
                      ) : (
                        groupedLedgerByCustomer.map((grp) => {
                          const isExpanded = expandedLedgerCustomerId === grp.customerId;
                          return (
                            <Fragment key={grp.customerId}>
                              <tr
                                onClick={() => toggleLedgerCustomer(grp.customerId)}
                                className={`cursor-pointer transition-colors ${
                                  isExpanded
                                    ? "bg-indigo-50/35 dark:bg-indigo-950/20"
                                    : "hover:bg-slate-50/80 dark:hover:bg-zinc-800/40"
                                }`}
                              >
                                <td className="py-3 px-4">
                                  <span
                                    className={`w-6 h-6 inline-flex items-center justify-center rounded-[4px] border transition-colors ${
                                      isExpanded
                                        ? "bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-indigo-950/50 dark:border-indigo-700"
                                        : "bg-slate-50 border-slate-200 text-slate-500 dark:bg-zinc-800 dark:border-zinc-700"
                                    }`}
                                  >
                                    {isExpanded ? (
                                      <ChevronDown className="w-3.5 h-3.5" />
                                    ) : (
                                      <ChevronRight className="w-3.5 h-3.5" />
                                    )}
                                  </span>
                                </td>
                                <td className="py-3 px-3">
                                  <p className="font-semibold text-[12.5px] text-slate-900 dark:text-zinc-100">
                                    {grp.customerName}
                                  </p>
                                  {grp.contactName && (
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                      {grp.contactName}
                                    </p>
                                  )}
                                </td>
                                <td className="py-3 px-3 text-center">
                                  <AdminBadge variant="neutral" className="!rounded-[4px]">
                                    {grp.rows.length} entries
                                  </AdminBadge>
                                </td>
                                <td className="py-3 px-3 text-center font-semibold text-rose-600 tabular-nums">
                                  {grp.totalBilled > 0
                                    ? `+${formatCurrency(grp.totalBilled)}`
                                    : "—"}
                                </td>
                                <td className="py-3 px-3 text-center font-semibold text-emerald-600 tabular-nums">
                                  {grp.totalPaid > 0
                                    ? `-${formatCurrency(grp.totalPaid)}`
                                    : "—"}
                                </td>
                                <td className="py-3 px-3 text-center">
                                  <AdminBadge
                                    variant={grp.currentDue > 0 ? "danger" : "success"}
                                    dot
                                    className="!rounded-[4px]"
                                  >
                                    {formatCurrency(grp.currentDue)}
                                  </AdminBadge>
                                </td>
                                <td
                                  className="py-3 px-4 text-right"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {grp.customerObj && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setPaymentModalCustomer(grp.customerObj);
                                        setEntryType("payment");
                                        setAmount(
                                          grp.customerObj.currentDue > 0
                                            ? String(grp.customerObj.currentDue)
                                            : ""
                                        );
                                      }}
                                      className="h-7 px-2.5 inline-flex items-center gap-1 !rounded-[4px] bg-indigo-600 hover:bg-indigo-700 text-white text-[11.5px] font-semibold transition-colors"
                                    >
                                      <Wallet className="w-3.5 h-3.5" />
                                      <span>Pay</span>
                                    </button>
                                  )}
                                </td>
                              </tr>

                              {isExpanded && (
                                <tr className="bg-slate-50/80 dark:bg-zinc-950/60">
                                  <td colSpan={7} className="p-3 pl-12">
                                    <div className="rounded-[5px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
                                      <table className="w-full text-xs text-left">
                                        <thead>
                                          <tr className="bg-slate-100/70 dark:bg-zinc-950/50 border-b border-slate-200 dark:border-zinc-800 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                            <th className="py-2 px-3.5">Transaction &amp; Date</th>
                                            <th className="py-2 px-3 text-center">Billed (+)</th>
                                            <th className="py-2 px-3 text-center">Paid (-)</th>
                                            <th className="py-2 px-3 text-center">Due After</th>
                                            <th className="py-2 px-3.5 text-right">Receipt</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                                          {grp.rows.map((row: any) => {
                                            const isSettledInvoice =
                                              row.hasPurchase &&
                                              row.billed > 0 &&
                                              row.paid >= row.billed;
                                            const isPartialInvoice =
                                              row.hasPurchase &&
                                              row.paid > 0 &&
                                              row.paid < row.billed;
                                            const badgeVariant = row.hasPurchase
                                              ? isSettledInvoice
                                                ? "success"
                                                : isPartialInvoice
                                                ? "warning"
                                                : "danger"
                                              : row.type === "payment"
                                              ? "success"
                                              : row.type === "return"
                                              ? "info"
                                              : "warning";
                                            const badgeLabel = row.hasPurchase
                                              ? isSettledInvoice
                                                ? "Order • Paid"
                                                : isPartialInvoice
                                                ? "Order • Partial"
                                                : "Order • Unpaid"
                                              : formatEntryTypeLabel(row.type);

                                            return (
                                              <tr
                                                key={row._id}
                                                className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/30 transition-colors"
                                              >
                                                <td className="py-2.5 px-3.5">
                                                  <div className="flex flex-wrap items-center gap-2">
                                                    <AdminBadge
                                                      variant={badgeVariant}
                                                      dot
                                                      className="!rounded-[4px]"
                                                    >
                                                      {badgeLabel}
                                                    </AdminBadge>
                                                    <span className="font-mono text-[11.5px] font-semibold text-slate-800 dark:text-zinc-100">
                                                      {row.invoiceNumber ||
                                                        row.receiptNumbers[0] ||
                                                        row.reference ||
                                                        "—"}
                                                    </span>
                                                  </div>
                                                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 mt-1">
                                                    <span>{formatDate(row.date)}</span>
                                                    {row.paymentMethod && (
                                                      <>
                                                        <span>•</span>
                                                        <span className="font-medium text-slate-600 dark:text-zinc-300">
                                                          {formatMethodLabel(row.paymentMethod)}
                                                        </span>
                                                      </>
                                                    )}
                                                    {row.receiptNumbers.length > 0 &&
                                                      row.invoiceNumber && (
                                                        <>
                                                          <span>•</span>
                                                          <span className="font-mono">
                                                            {row.receiptNumbers.join(", ")}
                                                          </span>
                                                        </>
                                                      )}
                                                    {!row.hasPurchase && row.notes && (
                                                      <>
                                                        <span>•</span>
                                                        <span className="truncate max-w-xs">
                                                          {row.notes}
                                                        </span>
                                                      </>
                                                    )}
                                                  </div>
                                                </td>
                                                <td className="py-2.5 px-3 text-center tabular-nums">
                                                  {row.billed > 0 ? (
                                                    <span className="text-[12.5px] font-semibold text-rose-600">
                                                      +{formatCurrency(row.billed)}
                                                    </span>
                                                  ) : (
                                                    <span className="text-slate-300">—</span>
                                                  )}
                                                </td>
                                                <td className="py-2.5 px-3 text-center tabular-nums">
                                                  {row.paid > 0 ? (
                                                    <span className="text-[12.5px] font-semibold text-emerald-600">
                                                      -{formatCurrency(row.paid)}
                                                    </span>
                                                  ) : (
                                                    <span className="text-slate-300">—</span>
                                                  )}
                                                </td>
                                                <td className="py-2.5 px-3 text-center font-bold text-[12.5px] text-slate-900 dark:text-zinc-100 tabular-nums">
                                                  {formatCurrency(row.balanceAfter)}
                                                </td>
                                                <td className="py-2.5 px-3.5 text-right">
                                                  {row.paymentEntry ? (
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        printPaymentReceipt(row.paymentEntry)
                                                      }
                                                      title="Print Payment Receipt"
                                                      className="h-7 px-2.5 inline-flex items-center gap-1 !rounded-[4px] border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-semibold transition-colors"
                                                    >
                                                      <Printer className="w-3 h-3 text-slate-500" />
                                                      <span>Receipt</span>
                                                    </button>
                                                  ) : (
                                                    <span className="text-slate-300">—</span>
                                                  )}
                                                </td>
                                              </tr>
                                            );
                                          })}
                                        </tbody>
                                      </table>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-slate-50/80 dark:bg-zinc-950/60 border-b border-slate-200 dark:border-zinc-800 text-slate-500 uppercase font-bold tracking-wider text-[10.5px]">
                      <th className="py-3 px-4">Transaction &amp; Date</th>
                      <th className="py-3 px-3 text-center">Billed (+)</th>
                      <th className="py-3 px-3 text-center">Paid (-)</th>
                      <th className="py-3 px-3 text-center">Due After</th>
                      <th className="py-3 px-4 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {consolidatedLedger.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400">
                          No ledger transactions found for this selection.
                        </td>
                      </tr>
                    ) : (
                      consolidatedLedger.map((row) => {
                        const isSettledInvoice =
                          row.hasPurchase && row.billed > 0 && row.paid >= row.billed;
                        const isPartialInvoice =
                          row.hasPurchase && row.paid > 0 && row.paid < row.billed;

                        const badgeVariant = row.hasPurchase
                          ? isSettledInvoice
                            ? "success"
                            : isPartialInvoice
                            ? "warning"
                            : "danger"
                          : row.type === "payment"
                          ? "success"
                          : row.type === "return"
                          ? "info"
                          : "warning";

                        const badgeLabel = row.hasPurchase
                          ? isSettledInvoice
                            ? "Order • Paid"
                            : isPartialInvoice
                            ? "Order • Partial"
                            : "Order • Unpaid"
                          : formatEntryTypeLabel(row.type);

                        return (
                          <tr
                            key={row._id}
                            className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                          >
                            <td className="py-3 px-4">
                              <div className="flex flex-wrap items-center gap-2">
                                <AdminBadge variant={badgeVariant} dot>
                                  {badgeLabel}
                                </AdminBadge>
                                <span className="font-mono text-[11.5px] font-semibold text-slate-800 dark:text-zinc-100">
                                  {row.invoiceNumber ||
                                    row.receiptNumbers[0] ||
                                    row.reference ||
                                    "—"}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 mt-1">
                                <span>{formatDate(row.date)}</span>
                                {row.paymentMethod && (
                                  <>
                                    <span>•</span>
                                    <span className="font-medium text-slate-600 dark:text-zinc-300">
                                      {formatMethodLabel(row.paymentMethod)}
                                    </span>
                                  </>
                                )}
                                {row.receiptNumbers.length > 0 && row.invoiceNumber && (
                                  <>
                                    <span>•</span>
                                    <span className="font-mono">
                                      {row.receiptNumbers.join(", ")}
                                    </span>
                                  </>
                                )}
                                {!row.hasPurchase && row.notes && (
                                  <>
                                    <span>•</span>
                                    <span className="truncate max-w-xs">{row.notes}</span>
                                  </>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-center tabular-nums">
                              {row.billed > 0 ? (
                                <span className="text-[12.5px] font-semibold text-rose-600">
                                  +{formatCurrency(row.billed)}
                                </span>
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-center tabular-nums">
                              {row.paid > 0 ? (
                                <span className="text-[12.5px] font-semibold text-emerald-600">
                                  -{formatCurrency(row.paid)}
                                </span>
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-center font-bold text-[13px] text-slate-900 dark:text-zinc-100 tabular-nums">
                              {formatCurrency(row.balanceAfter)}
                            </td>
                            <td className="py-3 px-4 text-right">
                              {row.paymentEntry ? (
                                <button
                                  type="button"
                                  onClick={() => printPaymentReceipt(row.paymentEntry)}
                                  title="Print Payment Receipt"
                                  className="h-8 px-2.5 inline-flex items-center gap-1 !rounded-[5px] border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11.5px] font-semibold transition-colors"
                                >
                                  <Printer className="w-3.5 h-3.5 text-slate-500" />
                                  <span>Receipt</span>
                                </button>
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              )
            ) : (
              /* Purchase & Invoice History Table */
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-slate-50/80 dark:bg-zinc-950/60 border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider text-[10.5px]">
                      <th className="py-2.5 px-4">Order / Invoice</th>
                      <th className="py-2.5 px-3 text-center">Date</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                      <th className="py-2.5 px-3 text-center">Total</th>
                      <th className="py-2.5 px-3 text-center">Paid</th>
                      <th className="py-2.5 px-3 text-center">Due</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {(selectedCustomer?.orders || []).map((ord: any) => {
                      const due = Number(ord.dueBalance || 0);
                      return (
                        <tr
                          key={ord._id}
                          className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                        >
                          <td className="py-2.5 px-4 font-mono">
                            <Link
                              href={`/admin/orders/${ord._id}`}
                              className="font-bold text-[12.5px] text-indigo-600 hover:underline block"
                            >
                              #{ord.orderNumber}
                            </Link>
                            <span className="text-[11px] text-slate-400">
                              {ord.invoiceNumber}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center text-slate-500 font-mono">
                            {formatDate(ord.createdAt)}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <AdminBadge
                              variant={
                                ord.paymentStatus === "paid"
                                  ? "success"
                                  : ord.paymentStatus === "partial"
                                  ? "warning"
                                  : "danger"
                              }
                              dot
                              className="capitalize !rounded-[4px]"
                            >
                              {ord.paymentStatus}
                            </AdminBadge>
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold tabular-nums">
                            {formatCurrency(ord.totalPrice)}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono text-emerald-600 font-semibold tabular-nums">
                            {formatCurrency(ord.advancePaid || 0)}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-center font-mono tabular-nums ${
                              due > 0
                                ? "text-rose-600 font-semibold"
                                : "text-slate-400 font-medium"
                            }`}
                          >
                            {formatCurrency(due)}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <Link
                                href={`/admin/orders/${ord._id}`}
                                className="h-7 px-2.5 inline-flex items-center gap-1 !rounded-[4px] border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-semibold transition-colors"
                              >
                                View
                              </Link>
                              {due > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPaymentModalCustomer(selectedCustomer);
                                    setEntryType("payment");
                                    setOrderId(ord._id);
                                    setAmount(String(due));
                                  }}
                                  className="h-7 px-2.5 inline-flex items-center gap-1 !rounded-[4px] bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold transition-colors"
                                >
                                  <Wallet className="w-3 h-3" />
                                  <span>Pay Due</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Record Payment / Ledger Entry Modal */}
      <AdminModal
        open={Boolean(paymentModalCustomer)}
        onClose={() => setPaymentModalCustomer(null)}
        title={`Record Transaction — ${paymentModalCustomer?.businessName || ""}`}
        subtitle={
          paymentModalCustomer
            ? `Current Outstanding Due: ${formatCurrency(paymentModalCustomer.currentDue)}`
            : undefined
        }
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleRecordEntry} className="space-y-4 pt-1 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Entry Type
              </label>
              <select
                value={entryType}
                onChange={(e) => setEntryType(e.target.value as any)}
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 !rounded-none text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              >
                <option value="payment">Payment Received</option>
                <option value="opening_balance">Previous / Opening Balance</option>
                <option value="adjustment">Credit Adjustment</option>
              </select>
            </div>
            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Amount (৳) *
              </label>
              <input
                type="number"
                min={0.01}
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] font-bold text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>
            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 !rounded-none text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              >
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="bkash">bKash</option>
                <option value="nagad">Nagad</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500 z-10">
                Payment Date
              </label>
              <ModernDatePicker
                value={paymentDate}
                onChange={setPaymentDate}
                presetMode="past"
                placeholder="Select date"
                className="w-full"
                triggerClassName="w-full h-11 !border-0 !ring-0 !rounded-[5px]"
              />
            </div>
          </div>

          {paymentModalCustomer?.orders?.length > 0 && (
            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Apply to Specific Invoice (Optional)
              </label>
              <select
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 !rounded-none text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              >
                <option value="">General Account Payment (Against Total Due)</option>
                {paymentModalCustomer.orders.map((ord: any) => (
                  <option key={ord._id} value={ord._id}>
                    {ord.invoiceNumber} — Total: {formatCurrency(ord.totalPrice)} (Due:{" "}
                    {formatCurrency(ord.dueBalance ?? 0)})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
              Transaction Reference
            </label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Cheque # / Bank Txn ID"
              className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
            />
          </div>
          <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
              Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional payment note"
              className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setPaymentModalCustomer(null)}
              className="h-9 px-4 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="h-9 px-4 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save & Generate Receipt"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Add / Edit Wholesale Customer Modal */}
      <AdminModal
        open={customerModalOpen}
        onClose={() => setCustomerModalOpen(false)}
        title={editingCustomer ? "Edit Wholesale Customer" : "Add Wholesale Customer"}
        subtitle="Manage corporate buyer contact details, discount, and opening balance."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveCustomer} className="space-y-4 pt-1 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Contact Name *
              </label>
              <input
                type="text"
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                required
                placeholder="e.g. Rahim Uddin"
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>
            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Business Name
              </label>
              <input
                type="text"
                value={cBusinessName}
                onChange={(e) => setCBusinessName(e.target.value)}
                placeholder="e.g. Dhaka Apparel Ltd"
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>
            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Email *
              </label>
              <input
                type="email"
                value={cEmail}
                onChange={(e) => setCEmail(e.target.value)}
                required
                placeholder="buyer@company.com"
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>
            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Phone
              </label>
              <input
                type="text"
                value={cPhone}
                onChange={(e) => setCPhone(e.target.value)}
                placeholder="+8801..."
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>
            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Tax ID / BIN
              </label>
              <input
                type="text"
                value={cTaxId}
                onChange={(e) => setCTaxId(e.target.value)}
                placeholder="BIN-123456"
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>
            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Custom Discount (%)
              </label>
              <input
                type="number"
                min={0}
                max={80}
                value={cDiscount}
                onChange={(e) => setCDiscount(Number(e.target.value) || 0)}
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>
            {!editingCustomer && (
              <div className="sm:col-span-2 relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Previous / Opening Due Balance (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={cOpeningBalance}
                  onChange={(e) => setCOpeningBalance(Number(e.target.value) || 0)}
                  className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setCustomerModalOpen(false)}
              className="h-9 px-4 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingCustomer}
              className="h-9 px-4 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {isSavingCustomer
                ? "Saving..."
                : editingCustomer
                ? "Save Changes"
                : "Add Customer"}
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Wholesale Customer"
        description={`Are you sure you want to delete ${
          deleteTarget?.businessName || deleteTarget?.name
        }? This action cannot be undone.`}
        confirmLabel="Delete Customer"
        loading={isDeleting}
      />
    </div>
  );
}
