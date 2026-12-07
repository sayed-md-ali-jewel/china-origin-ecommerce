"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { IProduct, IProductColor, IProductSize } from "@/types";
import { resolvePrice, calculateBulkTierDiscount } from "@/lib/pricing";
import { formatCurrency } from "@/lib/utils";
import { useCartStore } from "@/store/useCartStore";
import {
  Plus,
  Trash2,
  ShoppingBag,
  Send,
  Loader2,
  Upload,
  CheckCircle2,
  Layers,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

interface BulkRow {
  id: string;
  color: string;
  size: string;
  quantity: number;
}

interface BulkMultiRowFormProps {
  products: IProduct[];
  initialProductId?: string;
  initialQty?: number;
}

export default function BulkMultiRowForm({
  products,
  initialProductId,
  initialQty = 20,
}: BulkMultiRowFormProps) {
  const router = useRouter();
  const { addItem } = useCartStore();

  const [selectedProductId, setSelectedProductId] = useState<string>(
    initialProductId && products.some((p) => p._id === initialProductId)
      ? initialProductId
      : products[0]?._id || ""
  );

  const selectedProduct = useMemo(() => {
    return products.find((p) => p._id === selectedProductId) || products[0];
  }, [products, selectedProductId]);

  // Normalize product colors
  const productColors = useMemo(() => {
    if (!selectedProduct?.colors || selectedProduct.colors.length === 0) {
      return [{ _id: "std", name: "Standard", hex: "#111111" }];
    }
    return selectedProduct.colors.map((c, i) => {
      if (typeof c === "string") {
        return { _id: `col-${i}`, name: c, hex: "#111111" };
      }
      return { _id: c._id || `col-${i}`, name: c.name, hex: c.hex || "#111111" };
    });
  }, [selectedProduct]);

  // Normalize product sizes
  const productSizes = useMemo(() => {
    if (!selectedProduct?.sizes || selectedProduct.sizes.length === 0) {
      return [{ _id: "sz-std", name: "M" }];
    }
    return selectedProduct.sizes.map((s, i) => {
      if (typeof s === "string") {
        return { _id: `sz-${i}`, name: s };
      }
      return { _id: s._id || `sz-${i}`, name: s.name };
    });
  }, [selectedProduct]);

  // Rows state
  const [rows, setRows] = useState<BulkRow[]>([
    {
      id: "row-1",
      color: productColors[0]?.name || "Standard",
      size: productSizes[0]?.name || "M",
      quantity: Math.max(10, Math.floor(initialQty * 0.5)),
    },
    {
      id: "row-2",
      color: productColors[0]?.name || "Standard",
      size: productSizes[1]?.name || "L",
      quantity: Math.max(10, Math.floor(initialQty * 0.5)),
    },
  ]);

  // RFQ Submission state
  const [rfqName, setRfqName] = useState("");
  const [rfqPhone, setRfqPhone] = useState("");
  const [rfqCompany, setRfqCompany] = useState("");
  const [rfqMessage, setRfqMessage] = useState("");
  const [rfqLogoUrl, setRfqLogoUrl] = useState("");
  const [isSubmittingRfq, setIsSubmittingRfq] = useState(false);

  // Total Quantity of selected product across all rows
  const totalQuantity = useMemo(() => {
    return rows.reduce((acc, r) => acc + (r.quantity || 0), 0);
  }, [rows]);

  // Calculate bulk discount percent for the total quantity
  const bulkTierInfo = useMemo(() => {
    if (!selectedProduct) return { discountPercent: 0, tierApplied: undefined };
    if (selectedProduct.bulkTiers && selectedProduct.bulkTiers.length > 0) {
      return calculateBulkTierDiscount(100, totalQuantity, selectedProduct.bulkTiers);
    }
    return { discountPercent: 0, tierApplied: undefined };
  }, [selectedProduct, totalQuantity]);

  // Calculate row prices
  const rowCalculations = useMemo(() => {
    if (!selectedProduct) return [];
    return rows.map((r) => {
      const baseUnit = resolvePrice(selectedProduct, r.color, r.size);
      let discountedUnit = baseUnit;

      if (bulkTierInfo.discountPercent > 0) {
        discountedUnit =
          Math.round(baseUnit * (1 - bulkTierInfo.discountPercent / 100) * 100) / 100;
      }

      const rowTotal = Math.round(discountedUnit * (r.quantity || 0) * 100) / 100;
      const normalTotal = Math.round(baseUnit * (r.quantity || 0) * 100) / 100;

      return {
        ...r,
        baseUnitPrice: baseUnit,
        unitPrice: discountedUnit,
        rowTotal,
        rowSavings: Math.max(0, normalTotal - rowTotal),
      };
    });
  }, [selectedProduct, rows, bulkTierInfo]);

  const grandTotal = useMemo(() => {
    return rowCalculations.reduce((acc, r) => acc + r.rowTotal, 0);
  }, [rowCalculations]);

  const totalSavings = useMemo(() => {
    return rowCalculations.reduce((acc, r) => acc + r.rowSavings, 0);
  }, [rowCalculations]);

  const addRow = () => {
    setRows([
      ...rows,
      {
        id: `row-${Date.now()}`,
        color: productColors[0]?.name || "Standard",
        size: productSizes[0]?.name || "M",
        quantity: 15,
      },
    ]);
  };

  const removeRow = (id: string) => {
    if (rows.length <= 1) {
      toast.error("At least one color / size row is required");
      return;
    }
    setRows(rows.filter((r) => r.id !== id));
  };

  const updateRow = (id: string, field: "color" | "size" | "quantity", val: any) => {
    setRows(
      rows.map((r) =>
        r.id === id
          ? {
              ...r,
              [field]: field === "quantity" ? Math.max(1, parseInt(val) || 0) : val,
            }
          : r
      )
    );
  };

  // Add all lines to shopping bag
  const handleAddAllToCart = () => {
    if (!selectedProduct) return;
    const moq = selectedProduct.moq || 20;

    if (totalQuantity < moq) {
      toast.error(`Minimum Order Quantity (MOQ) for this garment is ${moq} pcs.`);
      return;
    }

    rowCalculations.forEach((item) => {
      addItem({
        productId: selectedProduct._id,
        title: selectedProduct.title,
        slug: selectedProduct.slug,
        image: selectedProduct.images?.[0] || "/placeholder.jpg",
        basePrice: item.unitPrice,
        quantity: item.quantity,
        size: item.size,
        color: item.color,
        moq,
        bulkPricing: selectedProduct.bulkPricing || [],
        isBulkAvailable: true,
      });
    });

    toast.success(`Added ${totalQuantity} pcs across ${rows.length} variants to shopping bag!`);
    router.push("/checkout");
  };

  // Submit RFQ Custom Quote Request
  const handleSubmitRfq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    if (!rfqName || !rfqPhone) {
      toast.error("Contact name and phone number are required");
      return;
    }

    setIsSubmittingRfq(true);

    try {
      const breakdownText = rows
        .map((r) => `${r.color} / ${r.size}: ${r.quantity} pcs`)
        .join("; ");
      const combinedMessage = `Color/Size breakdown: ${breakdownText}. ${rfqMessage}`.trim();

      const res = await fetch("/api/bulk/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: rfqName,
          phone: rfqPhone,
          company: rfqCompany,
          product: selectedProduct._id,
          estimatedQty: totalQuantity,
          message: combinedMessage,
          logoFile: rfqLogoUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit quote request");

      toast.success("Bulk order request submitted! Our corporate desk will reach out shortly.");
      setRfqMessage("");
      setRfqLogoUrl("");
    } catch (err: any) {
      toast.error(err.message || "Failed to submit request");
    } finally {
      setIsSubmittingRfq(false);
    }
  };

  return (
    <div className="space-y-10">
      {/* Product Selector */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-zinc-500 block mb-1">
              Select Garment Style for Bulk Production
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => {
                setSelectedProductId(e.target.value);
                const nextProd = products.find((p) => p._id === e.target.value);
                if (nextProd) {
                  const firstCol =
                    typeof nextProd.colors?.[0] === "string"
                      ? nextProd.colors[0]
                      : nextProd.colors?.[0]?.name || "Standard";
                  const firstSz =
                    typeof nextProd.sizes?.[0] === "string"
                      ? nextProd.sizes[0]
                      : nextProd.sizes?.[0]?.name || "M";
                  setRows([
                    { id: "row-1", color: firstCol, size: firstSz, quantity: 25 },
                  ]);
                }
              }}
              className="w-full sm:w-96 p-2.5 text-xs font-bold bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg"
            >
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title} ({p.brand}) - Base MSRP ${p.basePrice || p.price}
                </option>
              ))}
            </select>
          </div>

          {selectedProduct && (
            <div className="flex items-center gap-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-4 py-2 rounded-lg text-xs">
              <span className="font-semibold text-amber-900 dark:text-amber-200">
                MOQ: <strong>{selectedProduct.moq || 20} pcs</strong>
              </span>
              <span>&bull;</span>
              <span className="text-amber-800 dark:text-amber-300">
                Pre-Pack: {selectedProduct.sizeSetPacks || "Custom Mix"}
              </span>
            </div>
          )}
        </div>

        {/* Selected Product BulkTiers Strip */}
        {selectedProduct?.bulkTiers && selectedProduct.bulkTiers.length > 0 && (
          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center gap-3 text-xs">
            <span className="font-bold text-zinc-400 uppercase text-[11px] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Quantity Discount Breaks:
            </span>
            {selectedProduct.bulkTiers.map((t) => (
              <span
                key={t.minQty}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                  totalQuantity >= t.minQty
                    ? "bg-amber-600 text-white font-bold"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                }`}
              >
                {t.minQty}+ pcs: {t.discountPercent}% OFF
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Multi-Row Matrix Table */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-950 dark:text-white">
              Color, Size & Quantity Breakdown
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Add rows for each garment variant needed in your batch order.
            </p>
          </div>
          <button
            type="button"
            onClick={addRow}
            className="px-3 py-1.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold uppercase rounded flex items-center gap-1.5 shadow"
          >
            <Plus className="w-3.5 h-3.5" /> Add Row
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs divide-y divide-zinc-200 dark:divide-zinc-800">
            <thead className="text-[11px] font-bold uppercase text-zinc-500 bg-zinc-50 dark:bg-zinc-800">
              <tr>
                <th className="py-3 px-3">Color Swatch</th>
                <th className="py-3 px-3">Size Chip</th>
                <th className="py-3 px-3">Quantity (Pcs)</th>
                <th className="py-3 px-3">Unit Rate</th>
                <th className="py-3 px-3">Line Total</th>
                <th className="py-3 px-3 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {rowCalculations.map((row) => (
                <tr key={row.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30">
                  <td className="py-2.5 px-3">
                    <select
                      value={row.color}
                      onChange={(e) => updateRow(row.id, "color", e.target.value)}
                      className="p-1.5 border rounded bg-white dark:bg-zinc-800 text-xs font-semibold"
                    >
                      {productColors.map((c) => (
                        <option key={c._id || c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 px-3">
                    <select
                      value={row.size}
                      onChange={(e) => updateRow(row.id, "size", e.target.value)}
                      className="p-1.5 border rounded bg-white dark:bg-zinc-800 text-xs font-bold"
                    >
                      {productSizes.map((s) => (
                        <option key={s._id || s.name} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      min={1}
                      value={row.quantity}
                      onChange={(e) => updateRow(row.id, "quantity", e.target.value)}
                      className="w-24 p-1.5 border rounded text-center bg-white dark:bg-zinc-800 font-bold"
                    />
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-zinc-700 dark:text-zinc-300">
                    {formatCurrency(row.unitPrice)}/pc
                    {row.baseUnitPrice > row.unitPrice && (
                      <span className="text-[10px] text-zinc-400 line-through ml-1.5">
                        {formatCurrency(row.baseUnitPrice)}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 font-bold text-zinc-950 dark:text-white">
                    {formatCurrency(row.rowTotal)}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => removeRow(row.id)}
                      className="p-1 text-zinc-400 hover:text-red-500 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Live Calculation Summary */}
        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-xs">
            <p className="font-bold text-zinc-900 dark:text-zinc-100">
              Total Order Run: <span className="text-amber-600 text-sm font-extrabold">{totalQuantity} pcs</span>
            </p>
            {bulkTierInfo.discountPercent > 0 && (
              <p className="text-green-600 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {bulkTierInfo.discountPercent}% Volume Tier Discount Applied (Saved {formatCurrency(totalSavings)})
              </p>
            )}
          </div>

          <div className="flex items-center gap-4 text-right">
            <div>
              <span className="text-xs text-zinc-400 uppercase block">Estimated Subtotal</span>
              <span className="text-2xl font-extrabold text-zinc-950 dark:text-white">
                {formatCurrency(grandTotal)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleAddAllToCart}
              className="py-3 px-6 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-bold uppercase tracking-wider rounded-lg shadow-md flex items-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" /> Add All & Checkout
            </button>
          </div>
        </div>
      </div>

      {/* RFQ Custom Print / Logo Specification Form */}
      <form
        onSubmit={handleSubmitRfq}
        className="bg-amber-50/40 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/60 rounded-xl p-6 space-y-4"
      >
        <div>
          <h3 className="font-serif text-lg font-bold text-amber-950 dark:text-amber-200 uppercase tracking-wide">
            Need Custom Labeling, Embroidery or Formal Quotation?
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Submit your company credentials and attach tech packs or logo vector files. Our accounts desk generates custom quotation documents within 24 hours.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-[11px] font-semibold uppercase text-zinc-500 block mb-1">
              Contact Person *
            </label>
            <input
              type="text"
              value={rfqName}
              onChange={(e) => setRfqName(e.target.value)}
              placeholder="e.g. Michael Chang"
              required
              className="w-full p-2.5 text-xs bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase text-zinc-500 block mb-1">
              Phone / WhatsApp Number *
            </label>
            <input
              type="tel"
              value={rfqPhone}
              onChange={(e) => setRfqPhone(e.target.value)}
              placeholder="e.g. +880 1711-000000"
              required
              className="w-full p-2.5 text-xs bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase text-zinc-500 block mb-1">
              Company / Brand Name
            </label>
            <input
              type="text"
              value={rfqCompany}
              onChange={(e) => setRfqCompany(e.target.value)}
              placeholder="e.g. Apex Uniforms Ltd"
              className="w-full p-2.5 text-xs bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-[11px] font-semibold uppercase text-zinc-500 block mb-1">
              Special Instructions / Delivery Date / Packaging Notes
            </label>
            <textarea
              rows={2}
              value={rfqMessage}
              onChange={(e) => setRfqMessage(e.target.value)}
              placeholder="Custom neck label insertion, polybag barcode stickers, target dispatch date..."
              className="w-full p-2.5 text-xs bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase text-zinc-500 block mb-1">
              Logo / Tech Pack File URL (Optional)
            </label>
            <input
              type="text"
              value={rfqLogoUrl}
              onChange={(e) => setRfqLogoUrl(e.target.value)}
              placeholder="https://... logo.png or drive link"
              className="w-full p-2.5 text-xs bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg font-mono text-[11px]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmittingRfq}
          className="py-3 px-6 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow transition"
        >
          {isSubmittingRfq ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Submitting Request...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" /> Send Bulk Request ({totalQuantity} pcs)
            </>
          )}
        </button>
      </form>
    </div>
  );
}

