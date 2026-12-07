"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { IProduct } from "@/types";
import BulkMatrixTable, { MatrixRow } from "./BulkMatrixTable";
import BulkCsvUploader from "./BulkCsvUploader";
import BulkMultiRowForm from "./BulkMultiRowForm";
import { calculateProductPrice } from "@/lib/pricing";
import { formatCurrency } from "@/lib/utils";
import { useCartStore } from "@/store/useCartStore";
import { ModernDatePicker } from "@/components/ui/ModernDatePicker";
import {
  Layers,
  Send,
  ShoppingBag,
  FileSpreadsheet,
  CheckCircle,
  Clock,
  ShieldCheck,
  Building2,
  Calendar,
  Paperclip,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

interface BulkOrderPageClientProps {
  products: IProduct[];
  initialPrefillProduct?: string;
  initialPrefillQty?: number;
}

export default function BulkOrderPageClient({
  products,
  initialPrefillProduct,
  initialPrefillQty = 20,
}: BulkOrderPageClientProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const { addItem } = useCartStore();

  // Find prefill product if passed in URL
  const prefill = products.find((p) => p._id === initialPrefillProduct) || products[0];
  const initialColor = prefill?.colors?.[0]
    ? typeof prefill.colors[0] === "string"
      ? prefill.colors[0]
      : prefill.colors[0].name
    : "Crisp White";

  const [matrixRows, setMatrixRows] = useState<MatrixRow[]>([
    {
      id: "row-1",
      productId: prefill ? prefill._id : "",
      product: prefill,
      color: initialColor,
      quantities: {
        XS: 0,
        S: Math.floor(initialPrefillQty * 0.2),
        M: Math.floor(initialPrefillQty * 0.4),
        L: Math.floor(initialPrefillQty * 0.3),
        XL: Math.floor(initialPrefillQty * 0.1),
        "2XL": 0,
      },
    },
  ]);

  const [activeTab, setActiveTab] = useState<"multi-row" | "matrix" | "csv">("multi-row");
  const [isSubmittingQuote, setIsSubmittingQuote] = useState(false);

  // Quote Request Form fields
  const [rfqData, setRfqData] = useState({
    companyName: (session?.user as any)?.businessName || "",
    contactPerson: session?.user?.name || "",
    email: session?.user?.email || "",
    phone: "",
    deliveryAddress: "",
    expectedDeliveryDate: "",
    notes: "",
    attachedFile: "",
  });

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setRfqData({ ...rfqData, [e.target.name]: e.target.value });
  };

  // Convert imported CSV items to Matrix rows
  const handleItemsImported = (importedItems: any[]) => {
    const newRows: MatrixRow[] = importedItems.map((item, idx) => {
      const prod = products.find((p) => p._id === item.productId || p.slug === item.slug);
      return {
        id: `csv-${Date.now()}-${idx}`,
        productId: prod ? prod._id : item.productId,
        product: prod,
        color: item.color || "Standard",
        quantities: {
          [item.size || "M"]: item.quantity,
        },
      };
    });
    setMatrixRows([...matrixRows, ...newRows]);
    setActiveTab("matrix");
    toast.success("Spreadsheet items merged into your active matrix!");
  };

  // Extract flat list of items from matrix
  const getFlattenedItems = () => {
    const items: Array<{
      product: string;
      title: string;
      size: string;
      color: string;
      quantity: number;
    }> = [];

    matrixRows.forEach((row) => {
      Object.entries(row.quantities).forEach(([size, qty]) => {
        if (qty > 0 && row.product) {
          items.push({
            product: row.product._id,
            title: row.product.title,
            size,
            color: row.color,
            quantity: qty,
          });
        }
      });
    });

    return items;
  };

  // Submit Bulk RFQ Quote Request
  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();

    const flattenedItems = getFlattenedItems();
    if (flattenedItems.length === 0) {
      toast.error("Please specify quantities for at least one garment in the matrix.");
      return;
    }

    if (!rfqData.companyName || !rfqData.email || !rfqData.deliveryAddress) {
      toast.error("Please fill in company name, email, and destination address.");
      return;
    }

    setIsSubmittingQuote(true);

    try {
      const payload = {
        companyName: rfqData.companyName,
        guestName: rfqData.contactPerson,
        guestEmail: rfqData.email,
        guestPhone: rfqData.phone,
        deliveryAddress: rfqData.deliveryAddress,
        expectedDeliveryDate: rfqData.expectedDeliveryDate || undefined,
        message: rfqData.notes,
        attachedFile: rfqData.attachedFile,
        items: flattenedItems,
      };

      const res = await fetch("/api/bulk/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit quote request");

      toast.success(`Quotation #${data.quoteNumber} submitted successfully!`);
      router.push(`/account/quotes?newQuote=${data.quoteNumber}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to submit RFQ");
    } finally {
      setIsSubmittingQuote(false);
    }
  };

  // Direct Add All Matrix Items to Cart
  const handleAddAllToCart = () => {
    const flattenedItems = getFlattenedItems();
    if (flattenedItems.length === 0) {
      toast.error("Matrix is currently empty.");
      return;
    }

    let addedCount = 0;
    flattenedItems.forEach((it) => {
      const prod = products.find((p) => p._id === it.product);
      if (prod) {
        addItem({
          productId: prod._id,
          title: prod.title,
          slug: prod.slug,
          image: prod.images?.[0] || "/placeholder.jpg",
          basePrice: prod.discountPrice || prod.price,
          quantity: it.quantity,
          size: it.size,
          color: it.color,
          moq: prod.moq || 1,
          bulkPricing: prod.bulkPricing || [],
          isBulkAvailable: true,
        });
        addedCount += it.quantity;
      }
    });

    toast.success(`Added ${addedCount} units across all styles to your shopping bag!`);
  };

  return (
    <div className="sf-container py-10 space-y-10">
      {/* Page Title */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-xs font-bold uppercase tracking-widest mb-2">
            <Layers className="w-3.5 h-3.5" /> High-Volume Production Portal
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold uppercase tracking-wider text-zinc-950 dark:text-white">
            Bulk Order & RFQ Matrix
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 max-w-2xl mt-1">
            Build custom production runs with multi-size breakdown, upload purchase order spreadsheets, and request commercial quotations with guaranteed volume pricing.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab("multi-row")}
            className={`px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition ${
              activeTab === "multi-row"
                ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow"
                : "border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
            }`}
          >
            Multi-Row Builder
          </button>
          <button
            onClick={() => setActiveTab("matrix")}
            className={`px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition ${
              activeTab === "matrix"
                ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow"
                : "border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
            }`}
          >
            Matrix Grid
          </button>
          <button
            onClick={() => setActiveTab("csv")}
            className={`px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition flex items-center gap-1.5 ${
              activeTab === "csv"
                ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow"
                : "border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" /> Import Spreadsheet
          </button>
        </div>
      </div>

      {/* Main Interactive Tool Area */}
      {activeTab === "multi-row" ? (
        <BulkMultiRowForm
          products={products}
          initialProductId={initialPrefillProduct}
          initialQty={initialPrefillQty}
        />
      ) : activeTab === "csv" ? (
        <BulkCsvUploader onItemsImported={handleItemsImported} />
      ) : (
        <BulkMatrixTable
          products={products}
          matrixRows={matrixRows}
          onChange={setMatrixRows}
        />
      )}

      {/* Dual Next Step Options */}
      <div className="p-4 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 uppercase">
            Ready with your matrix configuration?
          </h4>
          <p className="text-xs text-zinc-500">
            You can either add these items straight to your cart to checkout with advance terms, or submit an official RFQ quotation request.
          </p>
        </div>
        <div className="flex gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleAddAllToCart}
            className="flex-1 sm:flex-none px-5 py-3 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition"
          >
            <ShoppingBag className="w-4 h-4" /> Add All To Bag
          </button>
          <a
            href="#rfq-form"
            className="flex-1 sm:flex-none px-5 py-3 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition text-center"
          >
            <Send className="w-4 h-4" /> Request Official RFQ
          </a>
        </div>
      </div>

      {/* RFQ Quote Request Form */}
      <div
        id="rfq-form"
        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 sm:p-8 space-y-6 shadow-sm"
      >
        <div className="border-b border-zinc-100 dark:border-zinc-800 pb-4">
          <h3 className="font-serif text-2xl font-bold uppercase tracking-wider text-zinc-950 dark:text-white">
            Commercial Quotation Request (RFQ)
          </h3>
          <p className="text-xs text-zinc-500 mt-1">
            Guests and registered wholesale partners can submit for custom packaging, volume discounts, and freight delivery.
          </p>
        </div>

        <form onSubmit={handleSubmitQuote} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[11px] font-semibold uppercase text-zinc-500 block mb-1">
                Company / Organization Name *
              </label>
              <input
                type="text"
                name="companyName"
                value={rfqData.companyName}
                onChange={handleInputChange}
                placeholder="e.g. Acme Retail Apparel Group LLC"
                required
                className="w-full p-2.5 text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold uppercase text-zinc-500 block mb-1">
                Contact Person Name
              </label>
              <input
                type="text"
                name="contactPerson"
                value={rfqData.contactPerson}
                onChange={handleInputChange}
                placeholder="Full name"
                className="w-full p-2.5 text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold uppercase text-zinc-500 block mb-1">
                Commercial Email Address *
              </label>
              <input
                type="email"
                name="email"
                value={rfqData.email}
                onChange={handleInputChange}
                required
                placeholder="procurement@company.com"
                className="w-full p-2.5 text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold uppercase text-zinc-500 block mb-1">
                Direct Phone
              </label>
              <input
                type="tel"
                name="phone"
                value={rfqData.phone}
                onChange={handleInputChange}
                placeholder="+1 (555) 000-0000"
                className="w-full p-2.5 text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-[11px] font-semibold uppercase text-zinc-500 block mb-1">
                Warehouse / Delivery Destination Address *
              </label>
              <input
                type="text"
                name="deliveryAddress"
                value={rfqData.deliveryAddress}
                onChange={handleInputChange}
                required
                placeholder="Facility address, city, state/country"
                className="w-full p-2.5 text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold uppercase text-zinc-500 block mb-1">
                Target Delivery Date
              </label>
              <ModernDatePicker
                value={rfqData.expectedDeliveryDate}
                onChange={(val) =>
                  setRfqData((prev) => ({ ...prev, expectedDeliveryDate: val }))
                }
                presetMode="future"
                placeholder="Select target date"
                className="w-full"
                triggerClassName="w-full h-10 bg-zinc-50 dark:bg-zinc-800"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold uppercase text-zinc-500 block mb-1">
                Design / Reference Specs File Link (Optional)
              </label>
              <input
                type="url"
                name="attachedFile"
                value={rfqData.attachedFile}
                onChange={handleInputChange}
                placeholder="https://drive.google.com/... or Figma link"
                className="w-full p-2.5 text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-[11px] font-semibold uppercase text-zinc-500 block mb-1">
                Custom Production Requirements or Notes
              </label>
              <textarea
                name="notes"
                rows={3}
                value={rfqData.notes}
                onChange={handleInputChange}
                placeholder="e.g. Need custom woven neck labels with our logo, custom polybag packaging, and SGS quality inspection certificate..."
                className="w-full p-2.5 text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmittingQuote}
            className="w-full sm:w-auto px-8 py-4 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg transition"
          >
            {isSubmittingQuote ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Submitting Quotation Request...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" /> Submit Commercial RFQ Quotation
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

