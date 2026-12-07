"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  Eye,
  FileCheck2,
  HardDrive,
  History,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Table2,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminField,
  AdminIconButton,
  AdminModal,
  AdminPage,
  AdminPageHeader,
  AdminStatCard,
  AdminTableWrapper,
  AdminTabs,
} from "@/components/admin/ui/AdminUI";
import { ModernSelect } from "@/components/ui/ModernSelect";

interface CollectionInfo {
  modelName: string;
  collectionName: string;
  label: string;
  recordCount: number;
  indexesCount: number;
  uniqueFields: string[];
  references: { path: string; targetModel: string; targetCollection: string }[];
  fieldCount: number;
}

interface OverviewData {
  databaseType: string;
  engineVersion: string;
  appVersion: string;
  schemaVersion: string;
  totalTables: number;
  totalRecords: number;
  estimatedSizeBytes: number;
  storageSizeBytes: number;
  latestBackupDate: string | null;
  availableBackupCount: number;
  dependencyOrder: string[];
  collections: CollectionInfo[];
}

interface BackupItem {
  _id: string;
  name: string;
  filename: string;
  backupType: "full" | "selective" | "data_only" | "schema_only" | "safety_pre_restore";
  format: "json" | "ndjson" | "csv";
  databaseType: string;
  fileSizeBytes: number;
  checksumSha256: string;
  encrypted: boolean;
  collections: string[];
  collectionCounts: Record<string, number>;
  totalRecords: number;
  status: "completed" | "failed" | "verified" | "corrupted";
  appVersion: string;
  schemaVersion: string;
  createdByName: string;
  notes?: string;
  createdAt: string;
}

interface OperationLogItem {
  _id: string;
  operationType: "export" | "import" | "restore" | "safety_backup" | "delete" | "verify";
  mode: string;
  status: "running" | "completed" | "failed" | "rolled_back";
  filename: string;
  startedAt: string;
  completedAt?: string;
  durationMs: number;
  totalTablesProcessed: number;
  totalRecordsProcessed: number;
  successfulRecords: number;
  failedRecords: number;
  skippedRecords: number;
  tableSummary: {
    collection: string;
    processed: number;
    inserted: number;
    updated: number;
    skipped: number;
    failed: number;
  }[];
  errors: string[];
  warnings: string[];
  actorName: string;
}

interface InspectionResult {
  valid: boolean;
  encrypted: boolean;
  format: "json" | "ndjson" | "csv";
  metadata: {
    databaseType: string;
    appVersion: string;
    schemaVersion: string;
    backupType: string;
    exportedAt: string;
    exportedBy: string;
    collections: string[];
    totalRecords: number;
  } | null;
  collections: {
    collectionName: string;
    label: string;
    backupCount: number;
    liveCount: number;
    knownModel: boolean;
    hasSchemaInBackup: boolean;
    missingDependencies: string[];
    potentialIdConflicts: number;
  }[];
  totalTables: number;
  totalRecords: number;
  compatible: boolean;
  warnings: string[];
  errors: string[];
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(val >= 100 || idx === 0 ? 0 : 1)} ${units[idx]}`;
}

function formatDate(d?: string | null): string {
  if (!d) return "—";
  return new Date(d).toLocaleString();
}

export default function AdminDatabaseClient() {
  const [activeTab, setActiveTab] = useState<"export" | "import" | "history" | "reports">("export");
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [backups, setBackups] = useState<BackupItem[]>([]);
  const [operations, setOperations] = useState<OperationLogItem[]>([]);

  // Export state
  const [backupType, setBackupType] = useState<"full" | "selective" | "data_only" | "schema_only">("full");
  const [exportFormat, setExportFormat] = useState<"json" | "ndjson" | "csv">("json");
  const [selectedCols, setSelectedCols] = useState<string[]>([]);
  const [exportName, setExportName] = useState("");
  const [exportNotes, setExportNotes] = useState("");
  const [encryptBackup, setEncryptBackup] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  // Import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [inspection, setInspection] = useState<InspectionResult | null>(null);
  const [importMode, setImportMode] = useState<"full" | "merge" | "selective" | "data_only">("merge");
  const [conflictStrategy, setConflictStrategy] = useState<"skip" | "overwrite">("skip");
  const [validateFK, setValidateFK] = useState(true);
  const [importSelectedCols, setImportSelectedCols] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [lastOperationResult, setLastOperationResult] = useState<OperationLogItem | null>(null);

  // Modals & filters
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [restoreTargetBackup, setRestoreTargetBackup] = useState<BackupItem | null>(null);
  const [restoreModeForSaved, setRestoreModeForSaved] = useState<"full" | "merge">("full");
  const [detailBackup, setDetailBackup] = useState<BackupItem | null>(null);
  const [detailOp, setDetailOp] = useState<OperationLogItem | null>(null);

  const [historySearch, setHistorySearch] = useState("");
  const [historyTypeFilter, setHistoryTypeFilter] = useState("all");
  const [reportSearch, setReportSearch] = useState("");

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/database/overview", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load database state");
      setOverview(data.overview);
      setBackups(data.backups || []);
      setOperations(data.operations || []);
      if (data.overview?.collections && selectedCols.length === 0) {
        setSelectedCols(data.overview.collections.map((c: CollectionInfo) => c.collectionName));
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to load database overview");
    } finally {
      setLoading(false);
    }
  }, [selectedCols.length]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const includeDependencies = () => {
    if (!overview) return;
    const map = new Map(overview.collections.map((c) => [c.collectionName, c]));
    const next = new Set(selectedCols);
    let changed = true;
    while (changed) {
      changed = false;
      for (const col of Array.from(next)) {
        const info = map.get(col);
        if (!info) continue;
        for (const ref of info.references) {
          if (!next.has(ref.targetCollection)) {
            next.add(ref.targetCollection);
            changed = true;
          }
        }
      }
    }
    setSelectedCols(Array.from(next));
    toast.success("Included all parent foreign-key collections");
  };

  const handleExport = async () => {
    if (backupType !== "full" && selectedCols.length === 0) {
      toast.error("Please select at least one table/collection to export");
      return;
    }
    if (exportFormat === "csv" && (backupType === "full" || selectedCols.length !== 1)) {
      toast.error("CSV export requires Selective mode with exactly 1 collection selected");
      return;
    }

    setExporting(true);
    setExportProgress(25);
    const timer = setInterval(() => {
      setExportProgress((p) => (p < 85 ? p + 12 : p));
    }, 300);

    try {
      const res = await fetch("/api/admin/database/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: exportName.trim() || undefined,
          notes: exportNotes.trim() || undefined,
          backupType,
          format: exportFormat,
          collections: backupType === "full" ? undefined : selectedCols,
          encrypt: encryptBackup && exportFormat !== "csv",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Export failed");

      setExportProgress(100);
      toast.success(`Backup created: ${data.backup.filename}`);
      setExportName("");
      setExportNotes("");
      await fetchAll();

      // Trigger browser download automatically
      window.open(`/api/admin/database/backups/${data.backup._id}`, "_blank");
    } catch (err: any) {
      toast.error(err?.message || "Database export failed");
    } finally {
      clearInterval(timer);
      setTimeout(() => {
        setExporting(false);
        setExportProgress(0);
      }, 500);
    }
  };

  const handleInspectFile = async (file: File) => {
    setUploadedFile(file);
    setInspection(null);
    setLastOperationResult(null);
    setInspecting(true);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("action", "inspect");

      const res = await fetch("/api/admin/database/import", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to inspect backup file");

      setInspection(data.inspection);
      const validCols = (data.inspection?.collections || [])
        .filter((c: any) => c.knownModel)
        .map((c: any) => c.collectionName);
      setImportSelectedCols(validCols);

      if (data.inspection?.valid) {
        toast.success("Backup file validated and preview ready");
      } else {
        toast.error(data.inspection?.errors?.[0] || "Backup validation failed");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to inspect backup file");
    } finally {
      setInspecting(false);
    }
  };

  const executeImport = async () => {
    if (!uploadedFile && !restoreTargetBackup) return;
    if (importMode === "full" || (restoreTargetBackup && restoreModeForSaved === "full")) {
      if (confirmText.trim().toUpperCase() !== "RESTORE") {
        toast.error('Type "RESTORE" to confirm full database replacement');
        return;
      }
    }

    setConfirmModalOpen(false);
    setImporting(true);
    setImportProgress(20);
    const timer = setInterval(() => {
      setImportProgress((p) => (p < 88 ? p + 10 : p));
    }, 350);

    try {
      let res: Response;
      if (restoreTargetBackup) {
        res = await fetch(`/api/admin/database/backups/${restoreTargetBackup._id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "restore",
            mode: restoreModeForSaved,
            conflictStrategy,
            confirmDestructive: restoreModeForSaved === "full",
            validateForeignKeys: validateFK,
          }),
        });
      } else {
        const fd = new FormData();
        fd.append("file", uploadedFile!);
        fd.append("action", "execute");
        fd.append("mode", importMode);
        fd.append("conflictStrategy", conflictStrategy);
        fd.append("confirmDestructive", String(importMode === "full"));
        fd.append("validateForeignKeys", String(validateFK));
        if (importMode === "selective") {
          fd.append("selectedCollections", JSON.stringify(importSelectedCols));
        }
        res = await fetch("/api/admin/database/import", {
          method: "POST",
          body: fd,
        });
      }

      const data = await res.json();
      setImportProgress(100);
      if (data.operationLog) {
        setLastOperationResult(data.operationLog);
      }
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.operationLog?.errors?.[0] || "Import failed");
      }

      toast.success(
        data.safetyBackupFilename
          ? `Database restored cleanly (Safety backup: ${data.safetyBackupFilename})`
          : "Database import completed successfully"
      );
      setRestoreTargetBackup(null);
      setConfirmText("");
      await fetchAll();
    } catch (err: any) {
      toast.error(err?.message || "Database import failed");
      await fetchAll();
    } finally {
      clearInterval(timer);
      setTimeout(() => {
        setImporting(false);
        setImportProgress(0);
      }, 500);
    }
  };

  const handleVerifyBackup = async (backup: BackupItem) => {
    try {
      const res = await fetch(`/api/admin/database/backups/${backup._id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Verification failed");
      if (data.valid) {
        toast.success(`Backup "${backup.filename}" passed SHA-256 & schema verification`);
      } else {
        toast.error(data.errors?.[0] || "Backup integrity check failed");
      }
      await fetchAll();
    } catch (err: any) {
      toast.error(err?.message || "Verification failed");
    }
  };

  const handleDeleteBackup = async (backup: BackupItem) => {
    if (!confirm(`Permanently delete backup "${backup.filename}"?`)) return;
    try {
      const res = await fetch(`/api/admin/database/backups/${backup._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      toast.success("Backup deleted");
      await fetchAll();
    } catch (err: any) {
      toast.error(err?.message || "Delete failed");
    }
  };

  const filteredBackups = useMemo(() => {
    return backups.filter((b) => {
      if (historyTypeFilter !== "all" && b.backupType !== historyTypeFilter) return false;
      if (historySearch.trim()) {
        const q = historySearch.toLowerCase();
        return (
          b.name.toLowerCase().includes(q) ||
          b.filename.toLowerCase().includes(q) ||
          b.createdByName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [backups, historySearch, historyTypeFilter]);

  const filteredOperations = useMemo(() => {
    return operations.filter((op) => {
      if (!reportSearch.trim()) return true;
      const q = reportSearch.toLowerCase();
      return (
        op.operationType.toLowerCase().includes(q) ||
        op.filename.toLowerCase().includes(q) ||
        op.actorName.toLowerCase().includes(q) ||
        op.status.toLowerCase().includes(q)
      );
    });
  }, [operations, reportSearch]);

  return (
    <AdminPage>
      <AdminPageHeader
        title="Database Backup & Restore"
        description="Export full or selective MongoDB snapshots, inspect & validate backup files, and restore with automatic pre-restore safety backups."
        badge={<AdminBadge variant="indigo">MongoDB</AdminBadge>}
        actions={
          <AdminButton variant="secondary" onClick={fetchAll} loading={loading}>
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </AdminButton>
        }
      />

      {/* Database Overview KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <AdminStatCard
          label="Database Engine"
          value={overview?.databaseType || "MongoDB"}
          subtext={`Mongoose v${overview?.engineVersion || "8.8"} • Schema ${overview?.schemaVersion || "—"}`}
          icon={<Database className="w-4 h-4" />}
          tone="indigo"
        />
        <AdminStatCard
          label="Collections / Tables"
          value={overview?.totalTables ?? "—"}
          subtext="Schema-mapped models"
          icon={<Table2 className="w-4 h-4" />}
          tone="sky"
        />
        <AdminStatCard
          label="Total Records"
          value={overview ? overview.totalRecords.toLocaleString() : "—"}
          subtext="Across all collections"
          icon={<FileCheck2 className="w-4 h-4" />}
          tone="emerald"
        />
        <AdminStatCard
          label="Estimated DB Size"
          value={overview ? formatBytes(overview.estimatedSizeBytes) : "—"}
          subtext={overview ? `Storage: ${formatBytes(overview.storageSizeBytes)}` : undefined}
          icon={<HardDrive className="w-4 h-4" />}
          tone="amber"
        />
        <AdminStatCard
          label="Available Backups"
          value={overview?.availableBackupCount ?? 0}
          subtext={
            overview?.latestBackupDate
              ? `Latest: ${new Date(overview.latestBackupDate).toLocaleDateString()}`
              : "No backups yet"
          }
          icon={<History className="w-4 h-4" />}
          tone="indigo"
        />
      </div>

      {/* Navigation Tabs (Flat Design) */}
      <div className="bg-white dark:bg-zinc-900 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 p-2.5 flex flex-wrap items-center gap-2">
        {[
          { id: "export" as const, label: "Export Database", icon: <Download className="w-3.5 h-3.5" /> },
          { id: "import" as const, label: "Import & Restore", icon: <Upload className="w-3.5 h-3.5" /> },
          {
            id: "history" as const,
            label: "Backup History",
            count: backups.length,
            icon: <HardDrive className="w-3.5 h-3.5" />,
          },
          {
            id: "reports" as const,
            label: "Operation Reports",
            count: operations.length,
            icon: <History className="w-3.5 h-3.5" />,
          },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`h-9 px-3.5 !rounded-[5px] border text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
                active
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:bg-slate-50"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold leading-none ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: EXPORT DATABASE */}
      {activeTab === "export" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          <div className="lg:col-span-1 bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-4 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Export Configuration
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Configure backup scope, format, and optional AES-256-GCM encryption.
              </p>
            </div>

            <div className="space-y-4 pt-1">
              <div className="relative">
                <label className="absolute -top-2 left-2.5 z-10 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Backup Scope
                </label>
                <ModernSelect
                  value={backupType}
                  onChange={(v: string) => setBackupType(v as any)}
                  ariaLabel="Backup Scope"
                  className="w-full"
                  triggerClassName="w-full h-11 !rounded-[5px] border-slate-200 dark:border-zinc-700 !bg-white dark:!bg-zinc-900 text-xs"
                  options={[
                    { value: "full", label: "Full Database Backup (Schema + All Data)" },
                    { value: "selective", label: "Selective Tables Backup" },
                    { value: "data_only", label: "Data-Only Export (Records Only)" },
                    { value: "schema_only", label: "Schema-Only Export (Fields, Refs & Indexes)" },
                  ]}
                />
              </div>

              <div className="space-y-1">
                <div className="relative">
                  <label className="absolute -top-2 left-2.5 z-10 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Export Format
                  </label>
                  <ModernSelect
                    value={exportFormat}
                    onChange={(v: string) => setExportFormat(v as any)}
                    ariaLabel="Export Format"
                    className="w-full"
                    triggerClassName="w-full h-11 !rounded-[5px] border-slate-200 dark:border-zinc-700 !bg-white dark:!bg-zinc-900 text-xs"
                    options={[
                      { value: "json", label: "JSON (EJSON + Schema + Indexes)" },
                      { value: "ndjson", label: "NDJSON (Streaming Large DB)" },
                      { value: "csv", label: "CSV (Single Table Tabular)" },
                    ]}
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  {exportFormat === "csv"
                    ? "CSV exports a single selected collection in tabular format."
                    : exportFormat === "ndjson"
                    ? "NDJSON streams line-by-line for large databases."
                    : "Structured EJSON preserving ObjectIds, Dates, and Indexes."}
                </p>
              </div>

              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Backup Label (Optional)
                </label>
                <input
                  type="text"
                  value={exportName}
                  onChange={(e) => setExportName(e.target.value)}
                  placeholder="e.g. Pre-Deployment Snapshot"
                  className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                />
              </div>

              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors p-2.5">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={exportNotes}
                  onChange={(e) => setExportNotes(e.target.value)}
                  placeholder="Reason for backup or release tag..."
                  className="w-full pt-1 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none resize-none"
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 bg-[#FAFBFD] dark:bg-zinc-950/50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={encryptBackup}
                  disabled={exportFormat === "csv"}
                  onChange={(e) => setEncryptBackup(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600"
                />
                <div className="flex-1 min-w-0">
                  <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-indigo-600" />
                    Encrypt Backup (AES-256-GCM)
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Protects stored backup file at rest (JSON / NDJSON).
                  </p>
                </div>
              </label>

              {exporting && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-zinc-400">
                    <span>Streaming collections &amp; computing SHA-256...</span>
                    <span>{exportProgress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 transition-all duration-300"
                      style={{ width: `${exportProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <AdminButton
                onClick={handleExport}
                loading={exporting}
                className="w-full !rounded-[5px]"
                size="lg"
              >
                <Download className="w-4 h-4" />
                {backupType === "full" ? "Export Full Database" : "Generate & Download Backup"}
              </AdminButton>
            </div>
          </div>

          <AdminCard
            title="Collections & Relationships"
            description={
              backupType === "full"
                ? "All 17 application collections will be exported in topological dependency order."
                : "Select collections to include in your export."
            }
            className="lg:col-span-2 !rounded-[5px]"
            headerAction={
              backupType !== "full" && (
                <div className="flex items-center gap-2">
                  <AdminButton variant="secondary" size="sm" onClick={includeDependencies}>
                    Auto-include Dependencies
                  </AdminButton>
                  <AdminButton
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setSelectedCols(overview?.collections.map((c) => c.collectionName) || [])
                    }
                  >
                    All
                  </AdminButton>
                  <AdminButton variant="ghost" size="sm" onClick={() => setSelectedCols([])}>
                    Clear
                  </AdminButton>
                </div>
              )
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(overview?.collections || []).map((col) => {
                const checked =
                  backupType === "full" || selectedCols.includes(col.collectionName);
                return (
                  <label
                    key={col.collectionName}
                    className={`flex items-start gap-3 p-3 rounded-[5px] border transition-colors cursor-pointer ${
                      checked
                        ? "border-indigo-500/60 bg-indigo-50/40 dark:bg-indigo-950/20"
                        : "border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800/50"
                    } ${backupType === "full" ? "opacity-90 cursor-default" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={backupType === "full"}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedCols((prev) => [...prev, col.collectionName]);
                        } else {
                          setSelectedCols((prev) =>
                            prev.filter((c) => c !== col.collectionName)
                          );
                        }
                      }}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-slate-900 dark:text-zinc-100 truncate">
                          {col.label}
                        </span>
                        <AdminBadge variant="neutral">
                          {col.recordCount.toLocaleString()} rows
                        </AdminBadge>
                      </div>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mt-0.5">
                        {col.collectionName} • {col.fieldCount} fields • {col.indexesCount} indexes
                      </p>
                      {col.references.length > 0 && (
                        <p className="text-[11px] text-indigo-600 dark:text-indigo-400 mt-1 truncate">
                          Refs: {Array.from(new Set(col.references.map((r) => r.targetCollection))).join(", ")}
                        </p>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </AdminCard>
        </div>
      )}

      {/* TAB 2: IMPORT & RESTORE */}
      {activeTab === "import" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <AdminCard
              title="1. Upload & Validate Backup"
              description="Upload a .json or .ndjson backup file (max 50MB). Nothing is modified until you confirm."
              className="lg:col-span-1"
            >
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleInspectFile(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                  dragOver
                    ? "border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/30"
                    : "border-slate-300 dark:border-zinc-700 hover:border-indigo-400 bg-slate-50/70 dark:bg-zinc-950/40"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.ndjson"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleInspectFile(file);
                  }}
                />
                <Upload className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                  {uploadedFile ? uploadedFile.name : "Drop backup file here or click to browse"}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
                  Supports .json and .ndjson (plain or AES-256-GCM encrypted)
                </p>
              </div>

              {inspecting && (
                <p className="text-xs text-indigo-600 font-medium mt-3">
                  Validating schema, metadata, and foreign-key dependencies...
                </p>
              )}

              {inspection && (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Validation Status
                    </span>
                    <AdminBadge variant={inspection.valid ? "success" : "danger"} dot>
                      {inspection.valid ? "Compatible & Valid" : "Invalid Backup"}
                    </AdminBadge>
                  </div>
                  {inspection.metadata && (
                    <div className="text-xs space-y-1 p-3 rounded-lg bg-slate-50 dark:bg-zinc-950/60 border border-slate-200 dark:border-zinc-800">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Type:</span>
                        <span className="font-medium">{inspection.metadata.backupType}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Schema:</span>
                        <span className="font-mono">{inspection.metadata.schemaVersion}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Exported:</span>
                        <span>{formatDate(inspection.metadata.exportedAt)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Encrypted:</span>
                        <span>{inspection.encrypted ? "Yes (AES-256-GCM)" : "No"}</span>
                      </div>
                    </div>
                  )}

                  {inspection.errors.map((err, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2"
                    >
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{err}</span>
                    </div>
                  ))}
                  {inspection.warnings.map((w, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}
            </AdminCard>

            <AdminCard
              title="2. Import Preview & Execution Mode"
              description="Review table counts, potential conflicts, and select an import strategy."
              className="lg:col-span-2"
            >
              {!inspection ? (
                <AdminEmptyState
                  icon={<Upload className="w-5 h-5" />}
                  title="No backup file inspected yet"
                  description="Upload a valid .json or .ndjson backup file on the left to inspect tables, relationships, and conflicts before importing."
                />
              ) : (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <AdminField label="Import Mode">
                      <ModernSelect
                        value={importMode}
                        onChange={(v: string) => setImportMode(v as any)}
                        options={[
                          { value: "merge", label: "Merge Import (Safe Upsert)" },
                          { value: "selective", label: "Selective Table Import" },
                          { value: "data_only", label: "Data-Only Import (Keep Schema)" },
                          { value: "full", label: "Full Restore (Replace All Data)" },
                        ]}
                      />
                    </AdminField>

                    {importMode !== "full" && (
                      <AdminField label="Duplicate / Conflict Strategy">
                        <ModernSelect
                          value={conflictStrategy}
                          onChange={(v: string) => setConflictStrategy(v as any)}
                          options={[
                            { value: "skip", label: "Skip Existing Records" },
                            { value: "overwrite", label: "Update / Overwrite Matching IDs" },
                          ]}
                        />
                      </AdminField>
                    )}

                    <AdminField label="Referential Integrity">
                      <label className="flex items-center gap-2 h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={validateFK}
                          onChange={(e) => setValidateFK(e.target.checked)}
                          className="rounded border-slate-300 text-indigo-600"
                        />
                        <span className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                          Enforce Foreign-Key Check
                        </span>
                      </label>
                    </AdminField>
                  </div>

                  {importMode === "full" && (
                    <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">Destructive Full Restore Selected</p>
                        <p className="mt-0.5">
                          An automatic safety backup will be created before replacing existing collections. If restoration fails, the system automatically rolls back to the safety snapshot.
                        </p>
                      </div>
                    </div>
                  )}

                  <AdminTableWrapper>
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/60">
                          {importMode === "selective" && <th className="py-2.5 px-3 w-10">Use</th>}
                          <th className="py-2.5 px-3">Collection</th>
                          <th className="py-2.5 px-3">Backup Rows</th>
                          <th className="py-2.5 px-3">Live DB Rows</th>
                          <th className="py-2.5 px-3">ID Conflicts</th>
                          <th className="py-2.5 px-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                        {inspection.collections.map((c) => (
                          <tr key={c.collectionName}>
                            {importMode === "selective" && (
                              <td className="py-2.5 px-3">
                                <input
                                  type="checkbox"
                                  disabled={!c.knownModel}
                                  checked={importSelectedCols.includes(c.collectionName)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setImportSelectedCols((prev) => [...prev, c.collectionName]);
                                    } else {
                                      setImportSelectedCols((prev) =>
                                        prev.filter((x) => x !== c.collectionName)
                                      );
                                    }
                                  }}
                                />
                              </td>
                            )}
                            <td className="py-2.5 px-3">
                              <p className="font-semibold text-slate-900 dark:text-zinc-100">
                                {c.label}
                              </p>
                              <p className="text-[11px] font-mono text-slate-500">
                                {c.collectionName}
                              </p>
                            </td>
                            <td className="py-2.5 px-3 font-medium">{c.backupCount}</td>
                            <td className="py-2.5 px-3 text-slate-500">{c.liveCount}</td>
                            <td className="py-2.5 px-3">
                              {c.potentialIdConflicts > 0 ? (
                                <AdminBadge variant="warning">
                                  {c.potentialIdConflicts}+ matches
                                </AdminBadge>
                              ) : (
                                <span className="text-slate-400">0</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3">
                              {!c.knownModel ? (
                                <AdminBadge variant="danger">Unknown</AdminBadge>
                              ) : c.missingDependencies.length > 0 ? (
                                <AdminBadge variant="warning">
                                  Needs {c.missingDependencies.join(", ")}
                                </AdminBadge>
                              ) : (
                                <AdminBadge variant="success">Ready</AdminBadge>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </AdminTableWrapper>

                  {importing && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-zinc-400">
                        <span>Importing collections in dependency order...</span>
                        <span>{importProgress}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 transition-all duration-300"
                          style={{ width: `${importProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end gap-2">
                    <AdminButton
                      variant={importMode === "full" ? "danger" : "primary"}
                      disabled={!inspection.valid || importing}
                      loading={importing}
                      onClick={() => {
                        setRestoreTargetBackup(null);
                        setConfirmText("");
                        setConfirmModalOpen(true);
                      }}
                    >
                      <RotateCcw className="w-4 h-4" />
                      {importMode === "full"
                        ? "Proceed to Full Restore"
                        : "Execute Database Import"}
                    </AdminButton>
                  </div>
                </div>
              )}
            </AdminCard>
          </div>

          {/* Operation Summary Report */}
          {lastOperationResult && (
            <AdminCard
              title="Latest Import Summary Report"
              description={`File: ${lastOperationResult.filename} • Mode: ${lastOperationResult.mode}`}
              headerAction={
                <AdminBadge
                  variant={lastOperationResult.status === "completed" ? "success" : "danger"}
                  dot
                >
                  {lastOperationResult.status.toUpperCase()}
                </AdminBadge>
              }
            >
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-zinc-950/50 border border-slate-200 dark:border-zinc-800">
                  <p className="text-[11px] text-slate-500">Tables Processed</p>
                  <p className="text-lg font-bold">{lastOperationResult.totalTablesProcessed}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-zinc-950/50 border border-slate-200 dark:border-zinc-800">
                  <p className="text-[11px] text-slate-500">Total Processed</p>
                  <p className="text-lg font-bold">{lastOperationResult.totalRecordsProcessed}</p>
                </div>
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300">Succeeded</p>
                  <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
                    {lastOperationResult.successfulRecords}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                  <p className="text-[11px] text-amber-700 dark:text-amber-300">Skipped</p>
                  <p className="text-lg font-bold text-amber-700 dark:text-amber-300">
                    {lastOperationResult.skippedRecords}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
                  <p className="text-[11px] text-rose-700 dark:text-rose-300">Failed</p>
                  <p className="text-lg font-bold text-rose-700 dark:text-rose-300">
                    {lastOperationResult.failedRecords}
                  </p>
                </div>
              </div>
              {lastOperationResult.errors.length > 0 && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 space-y-1">
                  {lastOperationResult.errors.map((e, i) => (
                    <p key={i}>• {e}</p>
                  ))}
                </div>
              )}
            </AdminCard>
          )}
        </div>
      )}

      {/* TAB 3: BACKUP HISTORY */}
      {activeTab === "history" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search backups by name, filename, or creator..."
                className="w-full h-9 pl-9 pr-3"
              />
            </div>
            <div className="w-full sm:w-56">
              <ModernSelect
                value={historyTypeFilter}
                onChange={setHistoryTypeFilter}
                options={[
                  { value: "all", label: "All Backup Types" },
                  { value: "full", label: "Full Backup" },
                  { value: "selective", label: "Selective" },
                  { value: "data_only", label: "Data Only" },
                  { value: "schema_only", label: "Schema Only" },
                  { value: "safety_pre_restore", label: "Safety Pre-Restore" },
                ]}
              />
            </div>
          </div>

          {filteredBackups.length === 0 ? (
            <AdminEmptyState
              icon={<HardDrive className="w-5 h-5" />}
              title="No backups found"
              description="Export a full or selective database backup to start building your backup history."
            />
          ) : (
            <AdminTableWrapper>
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/60">
                    <th className="py-3 px-4">Backup Name</th>
                    <th className="py-3 px-4">Type & Format</th>
                    <th className="py-3 px-4">Size</th>
                    <th className="py-3 px-4">Tables / Rows</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Created</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {filteredBackups.map((b) => (
                    <tr key={b._id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-zinc-100">
                            {b.name}
                          </span>
                          {b.encrypted && (
                            <AdminBadge variant="indigo">
                              <Lock className="w-3 h-3" /> Encrypted
                            </AdminBadge>
                          )}
                        </div>
                        <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                          {b.filename}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <AdminBadge variant="neutral">
                          {b.backupType.replace(/_/g, " ").toUpperCase()} • {b.format.toUpperCase()}
                        </AdminBadge>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs">
                        {formatBytes(b.fileSizeBytes)}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {b.collections.length} tables • {b.totalRecords.toLocaleString()} rows
                      </td>
                      <td className="py-3 px-4">
                        <AdminBadge
                          variant={
                            b.status === "verified" || b.status === "completed"
                              ? "success"
                              : "danger"
                          }
                          dot
                        >
                          {b.status.toUpperCase()}
                        </AdminBadge>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500">
                        <p>{formatDate(b.createdAt)}</p>
                        <p className="text-[11px]">by {b.createdByName}</p>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <AdminIconButton
                            title="View Backup Details"
                            onClick={() => setDetailBackup(b)}
                          >
                            <Eye className="w-4 h-4" />
                          </AdminIconButton>
                          <AdminIconButton
                            title="Verify SHA-256 Integrity"
                            tone="primary"
                            onClick={() => handleVerifyBackup(b)}
                          >
                            <ShieldCheck className="w-4 h-4" />
                          </AdminIconButton>
                          <AdminIconButton
                            title="Download Backup"
                            tone="success"
                            onClick={() =>
                              window.open(`/api/admin/database/backups/${b._id}`, "_blank")
                            }
                          >
                            <Download className="w-4 h-4" />
                          </AdminIconButton>
                          {b.format !== "csv" && b.backupType !== "schema_only" && (
                            <AdminIconButton
                              title="Restore from this Backup"
                              tone="warning"
                              onClick={() => {
                                setRestoreTargetBackup(b);
                                setRestoreModeForSaved("full");
                                setConfirmText("");
                                setConfirmModalOpen(true);
                              }}
                            >
                              <RotateCcw className="w-4 h-4" />
                            </AdminIconButton>
                          )}
                          <AdminIconButton
                            title="Delete Backup"
                            tone="danger"
                            onClick={() => handleDeleteBackup(b)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </AdminIconButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </AdminTableWrapper>
          )}
        </div>
      )}

      {/* TAB 4: OPERATION REPORTS */}
      {activeTab === "reports" && (
        <div className="bg-white dark:bg-zinc-900 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E8EAEF] dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Operation Reports
              </h2>
              <span className="px-2 py-0.5 rounded-[5px] bg-slate-100 dark:bg-zinc-800 text-[10px] font-bold text-slate-600 dark:text-zinc-300">
                {filteredOperations.length}
              </span>
              <span className="px-2 py-0.5 rounded-[5px] bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-700">
                {operations.filter((o) => o.status === "completed").length} Completed
              </span>
              {operations.some((o) => o.status === "failed") && (
                <span className="px-2 py-0.5 rounded-[5px] bg-rose-50 border border-rose-200 text-[10px] font-semibold text-rose-700">
                  {operations.filter((o) => o.status === "failed").length} Failed
                </span>
              )}
            </div>

            <div className="relative w-72 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                Filter Operation Logs
              </label>
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={reportSearch}
                onChange={(e) => setReportSearch(e.target.value)}
                placeholder="Search operation, file, actor..."
                className="w-full h-9 pl-8 pr-3 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>
          </div>

          {filteredOperations.length === 0 ? (
            <div className="p-8">
              <AdminEmptyState
                icon={<History className="w-5 h-5" />}
                title="No database operations logged yet"
                description="Every export, import, restore, verification, and deletion generates a structured report here."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E8EAEF] dark:border-zinc-800 bg-[#FAFBFD] dark:bg-zinc-950/60 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-4">Operation</th>
                    <th className="py-2.5 px-4">Filename</th>
                    <th className="py-2.5 px-4">Processed</th>
                    <th className="py-2.5 px-4">Duration</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4">Actor &amp; Time</th>
                    <th className="py-2.5 px-4 text-right">Report</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EAEF] dark:divide-zinc-800">
                  {filteredOperations.map((op) => {
                    const opLabel = op.operationType.replace(/_/g, " ").toUpperCase();
                    const opTone =
                      opLabel.includes("DELETE")
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : opLabel.includes("IMPORT") || opLabel.includes("RESTORE")
                        ? "bg-sky-50 text-sky-700 border-sky-200"
                        : "bg-indigo-50 text-indigo-700 border-indigo-200";
                    return (
                      <tr
                        key={op._id}
                        className="hover:bg-[#FAFBFD] dark:hover:bg-zinc-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-[4px] border text-[10px] font-bold ${opTone}`}
                            >
                              {opLabel}
                            </span>
                            {op.mode && op.mode !== "n/a" && (
                              <span className="px-1.5 py-0.5 rounded-[4px] bg-slate-100 dark:bg-zinc-800 text-[10px] font-medium text-slate-600 dark:text-zinc-300">
                                {op.mode}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11.5px] text-slate-700 dark:text-zinc-200">
                          <span className="block max-w-[280px] truncate" title={op.filename || ""}>
                            {op.filename || "—"}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="px-1.5 py-0.5 rounded-[4px] bg-slate-100 dark:bg-zinc-800 font-semibold text-slate-700 dark:text-zinc-200">
                              {op.totalTablesProcessed} tables
                            </span>
                            <span className="text-emerald-600 font-semibold">
                              {op.successfulRecords} ok
                            </span>
                            <span className="text-slate-400">/</span>
                            <span className="text-slate-600 dark:text-zinc-300">
                              {op.skippedRecords} skip
                            </span>
                            <span className="text-slate-400">/</span>
                            <span
                              className={
                                op.failedRecords > 0
                                  ? "text-rose-600 font-bold"
                                  : "text-slate-500"
                              }
                            >
                              {op.failedRecords} fail
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11.5px] text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                          <span className="px-1.5 py-0.5 rounded-[4px] bg-slate-50 dark:bg-zinc-800 border border-slate-200/80 dark:border-zinc-700">
                            {op.durationMs}ms
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <AdminBadge
                            variant={
                              op.status === "completed"
                                ? "success"
                                : op.status === "rolled_back"
                                ? "warning"
                                : "danger"
                            }
                            dot
                            className="!rounded-[4px]"
                          >
                            {op.status.replace(/_/g, " ").toUpperCase()}
                          </AdminBadge>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <p className="font-semibold text-slate-800 dark:text-zinc-100">
                            {op.actorName}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {formatDate(op.startedAt)}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setDetailOp(op)}
                            className="inline-flex items-center gap-1 h-7 px-2.5 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 dark:text-zinc-200 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5 text-indigo-600" /> View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Confirmation Modal */}
      <AdminModal
        open={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        title={
          restoreTargetBackup
            ? `Restore from "${restoreTargetBackup.name}"`
            : "Confirm Database Import"
        }
        subtitle="Verify operation mode and safety protections before proceeding."
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setConfirmModalOpen(false)}>
              Cancel
            </AdminButton>
            <AdminButton
              variant={
                (restoreTargetBackup ? restoreModeForSaved : importMode) === "full"
                  ? "danger"
                  : "primary"
              }
              onClick={executeImport}
            >
              <CheckCircle2 className="w-4 h-4" />
              Confirm & Execute
            </AdminButton>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {restoreTargetBackup && (
            <AdminField label="Restore Mode">
              <ModernSelect
                value={restoreModeForSaved}
                onChange={(v: string) => setRestoreModeForSaved(v as any)}
                options={[
                  { value: "full", label: "Full Restore (Auto Safety Backup + Replace)" },
                  { value: "merge", label: "Merge Restore (Upsert Existing Collections)" },
                ]}
              />
            </AdminField>
          )}

          {(restoreTargetBackup ? restoreModeForSaved : importMode) === "full" ? (
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300">
                <p className="font-semibold">Warning: Full Database Replacement</p>
                <p className="mt-1">
                  Existing records in restored collections will be replaced. An automatic{" "}
                  <strong>Safety Pre-Restore Backup</strong> will be created first so you can recover if anything fails.
                </p>
              </div>
              <AdminField label='Type "RESTORE" to confirm'>
                <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="RESTORE"
                  className="w-full h-9 px-3 font-mono"
                />
              </AdminField>
            </div>
          ) : (
            <p className="text-slate-600 dark:text-zinc-300">
              This will safely import records in topological dependency order using{" "}
              <strong>{importMode}</strong> mode with foreign-key validation{" "}
              <strong>{validateFK ? "enabled" : "disabled"}</strong>.
            </p>
          )}
        </div>
      </AdminModal>

      {/* Backup Details Modal */}
      <AdminModal
        open={Boolean(detailBackup)}
        onClose={() => setDetailBackup(null)}
        title={detailBackup?.name || "Backup Details"}
        subtitle={detailBackup?.filename}
        maxWidth="max-w-2xl"
      >
        {detailBackup && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 dark:bg-zinc-950/50 border border-slate-200 dark:border-zinc-800">
              <div>
                <span className="text-slate-500">SHA-256 Checksum</span>
                <p className="font-mono break-all mt-0.5">{detailBackup.checksumSha256 || "—"}</p>
              </div>
              <div>
                <span className="text-slate-500">App / Schema Version</span>
                <p className="font-mono mt-0.5">
                  v{detailBackup.appVersion} / {detailBackup.schemaVersion}
                </p>
              </div>
            </div>
            <AdminTableWrapper>
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/60">
                    <th className="py-2 px-3">Collection</th>
                    <th className="py-2 px-3 text-right">Records</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {detailBackup.collections.map((c) => (
                    <tr key={c}>
                      <td className="py-2 px-3 font-mono">{c}</td>
                      <td className="py-2 px-3 text-right">
                        {(detailBackup.collectionCounts?.[c] ?? 0).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </AdminTableWrapper>
          </div>
        )}
      </AdminModal>

      {/* Operation Report Modal */}
      <AdminModal
        open={Boolean(detailOp)}
        onClose={() => setDetailOp(null)}
        title={`Operation Report: ${detailOp?.operationType?.replace(/_/g, " ").toUpperCase() || ""}`}
        subtitle={detailOp?.filename || "System operation summary"}
        maxWidth="max-w-3xl"
      >
        {detailOp && (
          <div className="space-y-4 text-xs">
            {/* Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-2.5 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 bg-[#FAFBFD] dark:bg-zinc-950/50">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Status</p>
                <p className="font-bold text-slate-800 dark:text-zinc-100 mt-0.5 uppercase">
                  {detailOp.status.replace(/_/g, " ")}
                </p>
              </div>
              <div className="p-2.5 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 bg-[#FAFBFD] dark:bg-zinc-950/50">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Mode &amp; Duration</p>
                <p className="font-bold text-slate-800 dark:text-zinc-100 mt-0.5 font-mono">
                  {detailOp.mode || "n/a"} &bull; {detailOp.durationMs}ms
                </p>
              </div>
              <div className="p-2.5 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 bg-[#FAFBFD] dark:bg-zinc-950/50">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Actor</p>
                <p className="font-bold text-slate-800 dark:text-zinc-100 mt-0.5 truncate">
                  {detailOp.actorName}
                </p>
              </div>
              <div className="p-2.5 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 bg-[#FAFBFD] dark:bg-zinc-950/50">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Timestamp</p>
                <p className="font-semibold text-slate-700 dark:text-zinc-200 mt-0.5">
                  {formatDate(detailOp.startedAt)}
                </p>
              </div>
            </div>

            {detailOp.errors.length > 0 && (
              <div className="p-3 rounded-[5px] bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 space-y-1">
                <p className="font-semibold">Errors:</p>
                {detailOp.errors.map((e, i) => (
                  <p key={i}>• {e}</p>
                ))}
              </div>
            )}
            {detailOp.warnings.length > 0 && (
              <div className="p-3 rounded-[5px] bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 space-y-1">
                <p className="font-semibold">Warnings:</p>
                {detailOp.warnings.map((w, i) => (
                  <p key={i}>• {w}</p>
                ))}
              </div>
            )}

            {(detailOp.tableSummary || []).length > 0 ? (
              <div className="overflow-x-auto border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E8EAEF] dark:border-zinc-800 bg-[#FAFBFD] dark:bg-zinc-950/60 text-[10.5px] font-semibold uppercase text-slate-500">
                      <th className="py-2 px-3">Collection</th>
                      <th className="py-2 px-3">Processed</th>
                      <th className="py-2 px-3">Inserted</th>
                      <th className="py-2 px-3">Updated</th>
                      <th className="py-2 px-3">Skipped</th>
                      <th className="py-2 px-3">Failed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EAEF] dark:divide-zinc-800">
                    {(detailOp.tableSummary || []).map((t) => (
                      <tr key={t.collection}>
                        <td className="py-2 px-3 font-mono">{t.collection}</td>
                        <td className="py-2 px-3">{t.processed}</td>
                        <td className="py-2 px-3 text-emerald-600 font-semibold">{t.inserted}</td>
                        <td className="py-2 px-3 text-indigo-600 font-semibold">{t.updated}</td>
                        <td className="py-2 px-3 text-amber-600 font-semibold">{t.skipped}</td>
                        <td className="py-2 px-3 text-rose-600 font-semibold">{t.failed}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4 rounded-[5px] border border-dashed border-[#E8EAEF] dark:border-zinc-800 bg-[#FAFBFD] dark:bg-zinc-950/40 text-center text-slate-500">
                No per-collection breakdown recorded for this{" "}
                <span className="font-semibold uppercase">
                  {detailOp.operationType.replace(/_/g, " ")}
                </span>{" "}
                operation.
              </div>
            )}
          </div>
        )}
      </AdminModal>
    </AdminPage>
  );
}
