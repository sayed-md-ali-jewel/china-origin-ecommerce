"use client";

import { useState } from "react";
import { Upload, FileSpreadsheet, Download, CheckCircle, AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";

interface BulkCsvUploaderProps {
  onItemsImported: (items: any[]) => void;
}

export default function BulkCsvUploader({ onItemsImported }: BulkCsvUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<any>(null);

  const handleDownloadTemplate = () => {
    const csvContent =
      "slug,size,color,quantity\n" +
      "signature-egyptian-cotton-shirt,M,Crisp White,50\n" +
      "signature-egyptian-cotton-shirt,L,Navy Blue,50\n" +
      "raw-selvedge-denim-jeans,32,Jet Black,30\n" +
      "atelier-cashmere-crewneck,L,Heather Gray,25\n";

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "aura_bulk_order_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/bulk/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to process spreadsheet");
      }

      setUploadResult(data);
      toast.success(`Successfully parsed ${data.validRowCount} valid rows from ${file.name}`);

      if (data.validatedItems && data.validatedItems.length > 0) {
        onItemsImported(data.validatedItems);
      }
    } catch (err: any) {
      toast.error(err.message || "Spreadsheet upload failed");
    } finally {
      setIsUploading(false);
      // Reset input
      e.target.value = "";
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
            Batch Import via CSV / Excel (.xlsx)
          </h3>
        </div>
        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="inline-flex items-center gap-1.5 text-xs text-amber-800 dark:text-amber-400 font-semibold hover:underline"
        >
          <Download className="w-3.5 h-3.5" /> Download CSV Template
        </button>
      </div>

      <p className="text-xs text-zinc-500">
        Upload your purchase order spreadsheet with columns: <code>slug</code> or <code>sku</code>, <code>size</code>, <code>color</code>, and <code>quantity</code>.
      </p>

      {/* Upload Drop Zone */}
      <label className="border-2 border-dashed border-zinc-300 dark:border-zinc-700 hover:border-amber-500 dark:hover:border-amber-500 rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer transition bg-zinc-50/50 dark:bg-zinc-800/20">
        {isUploading ? (
          <div className="flex flex-col items-center gap-2 text-zinc-500">
            <Loader2 className="w-7 h-7 animate-spin text-amber-600" />
            <span className="text-xs font-semibold">Validating catalog stock & volume tiers...</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-zinc-500">
            <Upload className="w-8 h-8 text-zinc-400" />
            <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              Click to select or drag and drop spreadsheet (.csv, .xlsx)
            </span>
            <span className="text-[11px] text-zinc-400">Up to 500 rows per batch</span>
          </div>
        )}
        <input
          type="file"
          accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
          onChange={handleFileUpload}
          disabled={isUploading}
          className="hidden"
        />
      </label>

      {/* Upload Feedback Summary */}
      {uploadResult && (
        <div className="space-y-3 pt-2">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-lg flex items-center justify-between text-xs text-emerald-900 dark:text-emerald-200">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <span>
                <strong>{uploadResult.validRowCount} lines</strong> imported ({uploadResult.totalPieces.toLocaleString()} total units).
              </span>
            </div>
            <span className="font-bold">
              Est. Value: {formatCurrency(uploadResult.grandEstimatedTotal)}
            </span>
          </div>

          {uploadResult.errors && uploadResult.errors.length > 0 && (
            <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg space-y-1 text-xs text-red-900 dark:text-red-200">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                <span>{uploadResult.errors.length} rows could not be parsed:</span>
              </div>
              <ul className="list-disc list-inside space-y-0.5 text-[11px] text-red-700 dark:text-red-300">
                {uploadResult.errors.slice(0, 5).map((err: any, idx: number) => (
                  <li key={idx}>
                    Row {err.row}: {err.identifier} - {err.error}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

