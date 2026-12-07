import fs from "fs/promises";
import path from "path";
import mongoose from "mongoose";
import Papa from "papaparse";
import connectToDatabase from "@/lib/db";
import AuditLog from "@/models/AuditLog";
import DatabaseBackup, { IDatabaseBackup } from "@/models/DatabaseBackup";
import DatabaseOperationLog, {
  ITableOperationSummary,
} from "@/models/DatabaseOperationLog";
import {
  APP_VERSION,
  SCHEMA_VERSION,
  ModelDescriptor,
  deserializeDoc,
  extractObjectIdHex,
  getDbInstance,
  getRegisteredModelDescriptors,
  getTopologicalCollectionOrder,
  serializeDoc,
} from "@/lib/dbBackupRegistry";
import {
  computeSha256,
  decryptBackupEnvelope,
  encryptBackupString,
  ensureBackupDirectory,
  isEncryptedEnvelope,
  resolveSafeBackupPath,
} from "@/lib/dbBackupCrypto";

export interface BackupActor {
  id?: string;
  name: string;
  role: string;
}

export interface BackupMetadataPayload {
  formatVersion: string;
  databaseType: "mongodb";
  appVersion: string;
  schemaVersion: string;
  backupType: "full" | "selective" | "data_only" | "schema_only" | "safety_pre_restore";
  exportedAt: string;
  exportedBy: string;
  collections: string[];
  dependencyOrder: string[];
  recordCounts: Record<string, number>;
  totalRecords: number;
}

export interface BackupCollectionSchema {
  modelName: string;
  collectionName: string;
  fields: Record<string, { type: string; required: boolean; ref?: string }>;
  references: { path: string; targetModel: string; targetCollection: string }[];
  uniqueFields: string[];
  indexes: any[];
}

export interface BackupFilePayload {
  metadata: BackupMetadataPayload;
  schemas?: Record<string, BackupCollectionSchema>;
  data?: Record<string, any[]>;
}

export interface CreateBackupOptions {
  name?: string;
  backupType: "full" | "selective" | "data_only" | "schema_only" | "safety_pre_restore";
  format?: "json" | "ndjson" | "csv";
  collections?: string[];
  encrypt?: boolean;
  notes?: string;
  actor: BackupActor;
}

export interface BackupInspectionResult {
  valid: boolean;
  encrypted: boolean;
  format: "json" | "ndjson" | "csv";
  metadata: BackupMetadataPayload | null;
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

export interface ImportOptions {
  mode: "full" | "merge" | "selective" | "data_only";
  selectedCollections?: string[];
  conflictStrategy?: "skip" | "overwrite";
  confirmDestructive?: boolean;
  validateForeignKeys?: boolean;
  filename: string;
  actor: BackupActor;
}

const BATCH_SIZE = 250;

/**
 * Returns live MongoDB overview, schema descriptors, and backup summary stats.
 */
export async function getDatabaseOverview() {
  await connectToDatabase();
  const db = getDbInstance();
  if (!db) throw new Error("Database connection not initialized");

  const descriptors = getRegisteredModelDescriptors();
  const topoOrder = getTopologicalCollectionOrder(descriptors);

  let dbStats: any = {};
  try {
    dbStats = await db.stats();
  } catch {
    dbStats = {};
  }

  const collectionDetails = await Promise.all(
    descriptors.map(async (desc) => {
      let count = 0;
      let indexesCount = 0;
      try {
        count = await desc.model.countDocuments();
        const idxs = await desc.model.collection.indexes();
        indexesCount = idxs.length;
      } catch {
        count = 0;
      }
      return {
        modelName: desc.modelName,
        collectionName: desc.collectionName,
        label: desc.label,
        recordCount: count,
        indexesCount,
        uniqueFields: desc.uniqueFields,
        references: desc.references,
        fieldCount: Object.keys(desc.schemaFields).length,
      };
    })
  );

  const totalRecords = collectionDetails.reduce((acc, c) => acc + c.recordCount, 0);
  const latestBackup = await DatabaseBackup.findOne().sort({ createdAt: -1 }).lean();
  const backupCount = await DatabaseBackup.countDocuments();

  return {
    databaseType: "MongoDB",
    engineVersion: mongoose.version,
    appVersion: APP_VERSION,
    schemaVersion: SCHEMA_VERSION,
    totalTables: collectionDetails.length,
    totalRecords,
    estimatedSizeBytes: Number(dbStats?.dataSize || dbStats?.storageSize || 0),
    storageSizeBytes: Number(dbStats?.storageSize || 0),
    latestBackupDate: latestBackup?.createdAt || null,
    availableBackupCount: backupCount,
    dependencyOrder: topoOrder,
    collections: collectionDetails,
  };
}

/**
 * Generates a timestamped backup file on disk (`storage/db-backups/`) using batched cursor streaming
 * and records metadata in DatabaseBackup & DatabaseOperationLog.
 */
export async function createDatabaseBackup(opts: CreateBackupOptions): Promise<{
  backup: IDatabaseBackup;
  operationLog: any;
  rawContent: string;
}> {
  await connectToDatabase();
  await ensureBackupDirectory();

  const startedAt = new Date();
  const descriptors = getRegisteredModelDescriptors();
  const descriptorMap = new Map(descriptors.map((d) => [d.collectionName, d]));

  const targetCollections =
    opts.backupType === "full" || opts.backupType === "safety_pre_restore"
      ? getTopologicalCollectionOrder(descriptors)
      : getTopologicalCollectionOrder(
          descriptors,
          (opts.collections || []).filter((c) => descriptorMap.has(c))
        );

  if (targetCollections.length === 0) {
    throw new Error("No valid collections selected for export");
  }

  const format = opts.format || "json";
  if (format === "csv" && targetCollections.length > 1) {
    throw new Error("CSV export supports one collection at a time. Select a single collection or use JSON/NDJSON.");
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const prefix =
    opts.backupType === "safety_pre_restore"
      ? "safety-pre-restore"
      : opts.backupType === "schema_only"
      ? "schema"
      : opts.backupType === "selective"
      ? "selective"
      : opts.backupType === "data_only"
      ? "data-only"
      : "full-backup";

  const ext = format === "ndjson" ? "ndjson" : format === "csv" ? "csv" : "json";
  const filename = `china-origin-${prefix}-${timestamp}.${ext}`;
  const filePath = resolveSafeBackupPath(filename);

  const includeSchema = opts.backupType !== "data_only";
  const includeData = opts.backupType !== "schema_only";

  const recordCounts: Record<string, number> = {};
  const schemas: Record<string, BackupCollectionSchema> = {};
  const tableSummary: ITableOperationSummary[] = [];
  let totalRecords = 0;

  // Collect schema & indexes
  if (includeSchema) {
    for (const col of targetCollections) {
      const desc = descriptorMap.get(col)!;
      let indexes: any[] = [];
      try {
        indexes = await desc.model.collection.indexes();
      } catch {
        indexes = [];
      }
      schemas[col] = {
        modelName: desc.modelName,
        collectionName: desc.collectionName,
        fields: desc.schemaFields,
        references: desc.references,
        uniqueFields: desc.uniqueFields,
        indexes: indexes.filter((idx) => idx.name !== "_id_"),
      };
    }
  }

  let rawContent = "";

  if (format === "csv") {
    const col = targetCollections[0];
    const desc = descriptorMap.get(col)!;
    const rows: Record<string, any>[] = [];
    const cursor = desc.model.find().lean().cursor({ batchSize: BATCH_SIZE });
    for await (const doc of cursor) {
      const flat: Record<string, any> = {};
      for (const [k, v] of Object.entries(doc)) {
        if (v === null || v === undefined) flat[k] = "";
        else if (typeof v === "object") flat[k] = JSON.stringify(serializeDoc(v));
        else flat[k] = v;
      }
      rows.push(flat);
    }
    recordCounts[col] = rows.length;
    totalRecords = rows.length;
    tableSummary.push({
      collection: col,
      processed: rows.length,
      inserted: rows.length,
      updated: 0,
      skipped: 0,
      failed: 0,
    });
    rawContent = Papa.unparse(rows);
  } else if (format === "ndjson") {
    const lines: string[] = [];
    const dataMap: Record<string, any[]> = {};
    for (const col of targetCollections) {
      const desc = descriptorMap.get(col)!;
      let count = 0;
      if (includeData) {
        const cursor = desc.model.find().lean().cursor({ batchSize: BATCH_SIZE });
        for await (const doc of cursor) {
          lines.push(JSON.stringify({ __collection: col, doc: serializeDoc(doc) }));
          count++;
        }
      }
      recordCounts[col] = count;
      totalRecords += count;
      tableSummary.push({
        collection: col,
        processed: count,
        inserted: count,
        updated: 0,
        skipped: 0,
        failed: 0,
      });
    }
    const metadata: BackupMetadataPayload = {
      formatVersion: "1.0",
      databaseType: "mongodb",
      appVersion: APP_VERSION,
      schemaVersion: SCHEMA_VERSION,
      backupType: opts.backupType,
      exportedAt: startedAt.toISOString(),
      exportedBy: opts.actor.name,
      collections: targetCollections,
      dependencyOrder: targetCollections,
      recordCounts,
      totalRecords,
    };
    const headerLine = JSON.stringify({
      __header: true,
      metadata,
      ...(includeSchema ? { schemas } : {}),
    });
    rawContent = [headerLine, ...lines].join("\n");
    void dataMap;
  } else {
    // Standard structured JSON backup with batched cursor reads
    const data: Record<string, any[]> = {};
    for (const col of targetCollections) {
      const desc = descriptorMap.get(col)!;
      const docs: any[] = [];
      if (includeData) {
        const cursor = desc.model.find().lean().cursor({ batchSize: BATCH_SIZE });
        for await (const doc of cursor) {
          docs.push(serializeDoc(doc));
        }
      }
      data[col] = docs;
      recordCounts[col] = docs.length;
      totalRecords += docs.length;
      tableSummary.push({
        collection: col,
        processed: docs.length,
        inserted: docs.length,
        updated: 0,
        skipped: 0,
        failed: 0,
      });
    }

    const payload: BackupFilePayload = {
      metadata: {
        formatVersion: "1.0",
        databaseType: "mongodb",
        appVersion: APP_VERSION,
        schemaVersion: SCHEMA_VERSION,
        backupType: opts.backupType,
        exportedAt: startedAt.toISOString(),
        exportedBy: opts.actor.name,
        collections: targetCollections,
        dependencyOrder: targetCollections,
        recordCounts,
        totalRecords,
      },
      ...(includeSchema ? { schemas } : {}),
      ...(includeData ? { data } : {}),
    };

    rawContent = JSON.stringify(payload, null, 2);
  }

  let persistedContent = rawContent;
  let encrypted = false;
  if (opts.encrypt && format !== "csv") {
    const envelope = encryptBackupString(rawContent);
    persistedContent = JSON.stringify(envelope, null, 2);
    encrypted = true;
  }

  await fs.writeFile(filePath, persistedContent, "utf8");
  const stat = await fs.stat(filePath);
  const checksumSha256 = computeSha256(persistedContent);

  const backupDoc = await DatabaseBackup.create({
    name:
      opts.name?.trim() ||
      `${opts.backupType.replace(/_/g, " ").toUpperCase()} (${targetCollections.length} tables)`,
    filename,
    backupType: opts.backupType,
    format,
    databaseType: "mongodb",
    fileSizeBytes: stat.size,
    checksumSha256,
    encrypted,
    collections: targetCollections,
    collectionCounts: recordCounts,
    totalRecords,
    status: "completed",
    appVersion: APP_VERSION,
    schemaVersion: SCHEMA_VERSION,
    createdBy: opts.actor.id || undefined,
    createdByName: opts.actor.name,
    notes: opts.notes || "",
  });

  const completedAt = new Date();
  const opLog = await DatabaseOperationLog.create({
    operationType: opts.backupType === "safety_pre_restore" ? "safety_backup" : "export",
    mode:
      opts.backupType === "schema_only"
        ? "schema_only"
        : opts.backupType === "data_only"
        ? "data_only"
        : opts.backupType === "selective"
        ? "selective"
        : "full",
    status: "completed",
    filename,
    backupId: backupDoc._id,
    startedAt,
    completedAt,
    durationMs: completedAt.getTime() - startedAt.getTime(),
    totalTablesProcessed: targetCollections.length,
    totalRecordsProcessed: totalRecords,
    successfulRecords: totalRecords,
    failedRecords: 0,
    skippedRecords: 0,
    tableSummary,
    errors: [],
    warnings: [],
    actorId: opts.actor.id || undefined,
    actorName: opts.actor.name,
    actorRole: opts.actor.role,
  });

  await AuditLog.create({
    action: opts.backupType === "safety_pre_restore" ? "DB_SAFETY_BACKUP" : "DB_EXPORT",
    module: "system",
    entityId: String(backupDoc._id),
    summary: `Exported ${opts.backupType} database backup (${filename}, ${totalRecords} records)`,
    actorId: opts.actor.id || undefined,
    actorName: opts.actor.name,
    actorRole: opts.actor.role,
    metadata: { filename, backupType: opts.backupType, format, totalRecords },
  });

  return {
    backup: backupDoc.toObject() as IDatabaseBackup,
    operationLog: opLog.toObject(),
    rawContent: persistedContent,
  };
}

/**
 * Parses either a JSON or NDJSON backup string (decrypting if encrypted) into a normalized BackupFilePayload.
 */
export function parseBackupContent(rawText: string): {
  payload: BackupFilePayload;
  encrypted: boolean;
  format: "json" | "ndjson";
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error("Backup file is empty");
  }

  let decodedText = trimmed;
  let encrypted = false;

  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (isEncryptedEnvelope(parsed)) {
        decodedText = decryptBackupEnvelope(parsed);
        encrypted = true;
      } else {
        if (!parsed.metadata || parsed.metadata.databaseType !== "mongodb") {
          throw new Error("Invalid backup metadata: missing or incompatible databaseType");
        }
        return { payload: parsed as BackupFilePayload, encrypted: false, format: "json" };
      }
    } catch (err: any) {
      // Could be NDJSON if multiple lines exist
      if (!trimmed.includes("\n")) {
        throw new Error(err?.message || "Invalid JSON backup file");
      }
    }
  }

  // Try JSON again if decrypted
  if (encrypted && decodedText.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(decodedText);
      if (parsed?.metadata?.databaseType === "mongodb") {
        return { payload: parsed as BackupFilePayload, encrypted: true, format: "json" };
      }
    } catch {
      // fall through to NDJSON
    }
  }

  // Parse NDJSON
  const lines = decodedText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) throw new Error("Empty backup content");

  const headerObj = JSON.parse(lines[0]);
  if (!headerObj.__header || !headerObj.metadata || headerObj.metadata.databaseType !== "mongodb") {
    throw new Error("Invalid NDJSON backup header");
  }

  const data: Record<string, any[]> = {};
  for (const col of headerObj.metadata.collections || []) {
    data[col] = [];
  }

  for (let i = 1; i < lines.length; i++) {
    const row = JSON.parse(lines[i]);
    if (row.__collection && row.doc !== undefined) {
      if (!data[row.__collection]) data[row.__collection] = [];
      data[row.__collection].push(row.doc);
    }
  }

  return {
    payload: {
      metadata: headerObj.metadata,
      schemas: headerObj.schemas,
      data,
    },
    encrypted,
    format: "ndjson",
  };
}

/**
 * Inspects a backup payload against live Mongoose schemas without mutating the database.
 */
export async function inspectBackupContent(rawText: string): Promise<BackupInspectionResult> {
  await connectToDatabase();
  const warnings: string[] = [];
  const errors: string[] = [];

  let parsedResult: { payload: BackupFilePayload; encrypted: boolean; format: "json" | "ndjson" };
  try {
    parsedResult = parseBackupContent(rawText);
  } catch (err: any) {
    return {
      valid: false,
      encrypted: false,
      format: "json",
      metadata: null,
      collections: [],
      totalTables: 0,
      totalRecords: 0,
      compatible: false,
      warnings: [],
      errors: [err?.message || "Unable to parse backup file"],
    };
  }

  const { payload, encrypted, format } = parsedResult;
  const descriptors = getRegisteredModelDescriptors();
  const descMap = new Map(descriptors.map((d) => [d.collectionName, d]));

  if (payload.metadata.schemaVersion !== SCHEMA_VERSION) {
    warnings.push(
      `Schema version mismatch: backup is ${payload.metadata.schemaVersion}, current app is ${SCHEMA_VERSION}. Review field compatibility before restoring.`
    );
  }

  const cols = payload.metadata.collections || Object.keys(payload.data || {});
  const colSet = new Set(cols);
  const collectionPreviews = [];
  let totalRecords = 0;

  for (const col of cols) {
    const desc = descMap.get(col);
    const docs = payload.data?.[col] || [];
    totalRecords += docs.length;

    let liveCount = 0;
    let potentialIdConflicts = 0;
    const missingDependencies: string[] = [];

    if (!desc) {
      warnings.push(`Unknown collection "${col}" in backup — not mapped to an active application model.`);
    } else {
      liveCount = await desc.model.countDocuments();
      for (const ref of desc.references) {
        if (!colSet.has(ref.targetCollection)) {
          missingDependencies.push(ref.targetCollection);
        }
      }
      if (docs.length > 0 && liveCount > 0) {
        const sampleIds = docs
          .slice(0, 200)
          .map((d) => extractObjectIdHex(d._id))
          .filter(Boolean) as string[];
        if (sampleIds.length > 0) {
          potentialIdConflicts = await desc.model.countDocuments({
            _id: { $in: sampleIds },
          });
        }
      }
    }

    collectionPreviews.push({
      collectionName: col,
      label: desc?.label || col,
      backupCount: docs.length,
      liveCount,
      knownModel: Boolean(desc),
      hasSchemaInBackup: Boolean(payload.schemas?.[col]),
      missingDependencies,
      potentialIdConflicts,
    });
  }

  return {
    valid: errors.length === 0,
    encrypted,
    format,
    metadata: payload.metadata,
    collections: collectionPreviews,
    totalTables: collectionPreviews.length,
    totalRecords,
    compatible: errors.length === 0,
    warnings,
    errors,
  };
}

function extractPathValues(obj: any, dotPath: string): any[] {
  const parts = dotPath.split(".");
  let current: any[] = [obj];
  for (const part of parts) {
    const next: any[] = [];
    for (const item of current) {
      if (item === null || item === undefined) continue;
      if (Array.isArray(item)) {
        for (const el of item) {
          if (el && typeof el === "object" && el[part] !== undefined) {
            next.push(el[part]);
          }
        }
      } else if (typeof item === "object" && item[part] !== undefined) {
        next.push(item[part]);
      }
    }
    current = next;
  }
  return current.flatMap((v) => (Array.isArray(v) ? v : [v]));
}

/**
 * Validates foreign key references for a collection's documents against existing live IDs
 * plus IDs present in the current import batch.
 * Required references produce blocking errors; optional references produce warnings.
 */
async function findOrphanedReferences(
  desc: ModelDescriptor,
  docs: any[],
  incomingIdSets: Map<string, Set<string>>,
  liveIdCache: Map<string, Set<string>>
): Promise<{ errors: string[]; warnings: string[] }> {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (desc.references.length === 0 || docs.length === 0) {
    return { errors, warnings };
  }

  const allLiveDescriptors = new Map(
    getRegisteredModelDescriptors().map((d) => [d.collectionName, d])
  );

  for (const ref of desc.references) {
    const targetDesc = allLiveDescriptors.get(ref.targetCollection);
    if (!targetDesc) continue;

    if (!liveIdCache.has(ref.targetCollection)) {
      const ids = await targetDesc.model.find({}, { _id: 1 }).lean();
      liveIdCache.set(
        ref.targetCollection,
        new Set(ids.map((x: any) => String(x._id)))
      );
    }

    const liveSet = liveIdCache.get(ref.targetCollection)!;
    const incomingSet = incomingIdSets.get(ref.targetCollection);
    const isRequired = Boolean(desc.schemaFields[ref.path]?.required);

    for (let i = 0; i < docs.length; i++) {
      const doc = docs[i];
      const vals = extractPathValues(doc, ref.path);
      if (vals.length === 0) continue;

      const docIdLabel = extractObjectIdHex(doc._id) || "no-id";
      for (const v of vals) {
        const hex = extractObjectIdHex(v);
        if (!hex) continue;
        if (!liveSet.has(hex) && !(incomingSet && incomingSet.has(hex))) {
          const msg = `Collection "${desc.collectionName}" record #${i + 1} (${docIdLabel}) references missing ${ref.targetCollection}.${ref.path} = ${hex}`;
          if (isRequired) {
            if (errors.length < 25) errors.push(msg);
          } else {
            if (warnings.length < 25) warnings.push(`${msg} (optional ref)`);
          }
          if (errors.length >= 25) return { errors, warnings };
        }
      }
    }
  }
  return { errors, warnings };
}

/**
 * Safely executes database import / restore with pre-restore safety backup,
 * topological ordering, foreign-key validation, and automatic rollback on failure.
 */
export async function executeDatabaseImport(
  rawText: string,
  opts: ImportOptions
) {
  await connectToDatabase();
  const startedAt = new Date();
  const { payload } = parseBackupContent(rawText);

  if (opts.mode === "full" && !opts.confirmDestructive) {
    throw new Error("Full restore requires explicit administrator confirmation.");
  }

  const descriptors = getRegisteredModelDescriptors();
  const descMap = new Map(descriptors.map((d) => [d.collectionName, d]));

  const requestedCollections =
    opts.mode === "selective" && opts.selectedCollections?.length
      ? opts.selectedCollections
      : payload.metadata.collections || Object.keys(payload.data || {});

  const orderedCollections = getTopologicalCollectionOrder(
    descriptors,
    requestedCollections.filter((c) => descMap.has(c))
  );

  if (orderedCollections.length === 0) {
    throw new Error("No valid target collections found in backup.");
  }

  // Build incoming ID sets for FK verification across collections in this import
  const incomingIdSets = new Map<string, Set<string>>();
  for (const col of orderedCollections) {
    const docs = payload.data?.[col] || [];
    incomingIdSets.set(
      col,
      new Set(docs.map((d) => extractObjectIdHex(d._id)).filter(Boolean) as string[])
    );
  }

  const warnings: string[] = [];
  const errors: string[] = [];
  const liveIdCache = new Map<string, Set<string>>();

  // Create automatic safety pre-restore backup before destructive Full Restore
  let safetyBackupFilename: string | null = null;
  let safetyBackupRaw: string | null = null;
  if (opts.mode === "full") {
    const safety = await createDatabaseBackup({
      name: `Auto Safety Backup before ${opts.filename}`,
      backupType: "safety_pre_restore",
      format: "json",
      actor: opts.actor,
      notes: `Automatic pre-restore snapshot prior to importing ${opts.filename}`,
    });
    safetyBackupFilename = safety.backup.filename;
    safetyBackupRaw = safety.rawContent;
  }

  const tableSummary: ITableOperationSummary[] = [];
  let totalRecordsProcessed = 0;
  let successfulRecords = 0;
  let failedRecords = 0;
  let skippedRecords = 0;

  try {
    if (opts.mode === "full") {
      // Clear collections in reverse dependency order
      for (const col of [...orderedCollections].reverse()) {
        const desc = descMap.get(col)!;
        await desc.model.deleteMany({});
      }

      // Insert in topological order in batches
      for (const col of orderedCollections) {
        const desc = descMap.get(col)!;
        const rawDocs = payload.data?.[col] || [];
        let inserted = 0;

        for (let i = 0; i < rawDocs.length; i += BATCH_SIZE) {
          const batch = rawDocs.slice(i, i + BATCH_SIZE).map((d) => deserializeDoc(d));
          if (batch.length > 0) {
            await desc.model.collection.insertMany(batch, { ordered: true });
            inserted += batch.length;
          }
        }

        // Recreate custom indexes if present in backup schema
        const backupIndexes = payload.schemas?.[col]?.indexes || [];
        for (const idx of backupIndexes) {
          if (idx?.key && idx?.name !== "_id_") {
            try {
              const { key, v, ns, ...options } = idx;
              void v;
              void ns;
              await desc.model.collection.createIndex(key, options);
            } catch (idxErr: any) {
              warnings.push(`Index notice on ${col}.${idx.name}: ${idxErr?.message}`);
            }
          }
        }

        // Post-restore record count verification
        const liveCount = await desc.model.countDocuments();
        if (liveCount !== rawDocs.length) {
          throw new Error(
            `Post-restore count mismatch on "${col}": expected ${rawDocs.length}, got ${liveCount}`
          );
        }

        tableSummary.push({
          collection: col,
          processed: rawDocs.length,
          inserted,
          updated: 0,
          skipped: 0,
          failed: 0,
        });
        totalRecordsProcessed += rawDocs.length;
        successfulRecords += inserted;
      }
    } else {
      // Merge / Selective / Data-Only
      const strategy = opts.conflictStrategy || "skip";
      for (const col of orderedCollections) {
        const desc = descMap.get(col)!;
        const rawDocs = payload.data?.[col] || [];
        let inserted = 0;
        let updated = 0;
        let skipped = 0;
        let failed = 0;

        for (const rawDoc of rawDocs) {
          const doc = deserializeDoc(rawDoc);
          totalRecordsProcessed++;

          const uniqueFilterConditions: any[] = [];
          if (doc._id) uniqueFilterConditions.push({ _id: doc._id });
          for (const uField of desc.uniqueFields) {
            if (doc[uField] !== undefined && doc[uField] !== null && doc[uField] !== "") {
              uniqueFilterConditions.push({ [uField]: doc[uField] });
            }
          }

          const existing =
            uniqueFilterConditions.length > 0
              ? await desc.model.collection.findOne({ $or: uniqueFilterConditions })
              : null;

          if (existing) {
            if (strategy === "overwrite") {
              if (opts.validateForeignKeys !== false) {
                const fkResult = await findOrphanedReferences(
                  desc,
                  [rawDoc],
                  incomingIdSets,
                  liveIdCache
                );
                if (fkResult.warnings.length > 0 && warnings.length < 50) {
                  warnings.push(...fkResult.warnings);
                }
                if (fkResult.errors.length > 0) {
                  failed++;
                  failedRecords++;
                  if (errors.length < 50) errors.push(...fkResult.errors);
                  continue;
                }
              }
              const { _id: _omitId, ...rest } = doc;
              void _omitId;
              await desc.model.collection.updateOne(
                { _id: existing._id },
                { $set: rest }
              );
              updated++;
              successfulRecords++;
            } else {
              skipped++;
              skippedRecords++;
            }
          } else {
            if (opts.validateForeignKeys !== false) {
              const fkResult = await findOrphanedReferences(
                desc,
                [rawDoc],
                incomingIdSets,
                liveIdCache
              );
              if (fkResult.warnings.length > 0 && warnings.length < 50) {
                warnings.push(...fkResult.warnings);
              }
              if (fkResult.errors.length > 0) {
                failed++;
                failedRecords++;
                if (errors.length < 50) errors.push(...fkResult.errors);
                continue;
              }
            }
            try {
              const res = await desc.model.collection.insertOne(doc);
              if (liveIdCache.has(col)) {
                liveIdCache.get(col)!.add(String(res.insertedId));
              }
              inserted++;
              successfulRecords++;
            } catch (insErr: any) {
              failed++;
              failedRecords++;
              errors.push(`${col} insert error: ${insErr?.message}`);
            }
          }
        }

        tableSummary.push({
          collection: col,
          processed: rawDocs.length,
          inserted,
          updated,
          skipped,
          failed,
        });
      }
    }

    const completedAt = new Date();
    const status = failedRecords > 0 && opts.mode !== "full" ? "completed" : "completed";
    const opLog = await DatabaseOperationLog.create({
      operationType: opts.mode === "full" ? "restore" : "import",
      mode: opts.mode,
      status,
      filename: opts.filename,
      startedAt,
      completedAt,
      durationMs: completedAt.getTime() - startedAt.getTime(),
      totalTablesProcessed: orderedCollections.length,
      totalRecordsProcessed,
      successfulRecords,
      failedRecords,
      skippedRecords,
      tableSummary,
      errors,
      warnings,
      actorId: opts.actor.id || undefined,
      actorName: opts.actor.name,
      actorRole: opts.actor.role,
    });

    await AuditLog.create({
      action: opts.mode === "full" ? "DB_FULL_RESTORE" : "DB_IMPORT",
      module: "system",
      entityId: String(opLog._id),
      summary: `${opts.mode.toUpperCase()} import from ${opts.filename}: ${successfulRecords} succeeded, ${skippedRecords} skipped, ${failedRecords} failed`,
      actorId: opts.actor.id || undefined,
      actorName: opts.actor.name,
      actorRole: opts.actor.role,
      metadata: {
        filename: opts.filename,
        mode: opts.mode,
        safetyBackupFilename,
        successfulRecords,
        skippedRecords,
        failedRecords,
      },
    });

    return {
      success: true,
      operationLog: opLog.toObject(),
      safetyBackupFilename,
    };
  } catch (err: any) {
    errors.push(err?.message || "Import failed");
    let finalStatus: "failed" | "rolled_back" = "failed";

    // Automatic recovery from pre-restore safety backup if Full Restore failed
    if (opts.mode === "full" && safetyBackupRaw) {
      try {
        const { payload: safetyPayload } = parseBackupContent(safetyBackupRaw);
        const safetyCols = getTopologicalCollectionOrder(
          descriptors,
          safetyPayload.metadata.collections
        );
        for (const col of [...safetyCols].reverse()) {
          const desc = descMap.get(col);
          if (desc) await desc.model.deleteMany({});
        }
        for (const col of safetyCols) {
          const desc = descMap.get(col);
          const docs = (safetyPayload.data?.[col] || []).map((d) => deserializeDoc(d));
          if (desc && docs.length > 0) {
            await desc.model.collection.insertMany(docs, { ordered: true });
          }
        }
        finalStatus = "rolled_back";
        warnings.push(
          `Automatic rollback succeeded from safety backup: ${safetyBackupFilename}`
        );
      } catch (rbErr: any) {
        errors.push(`Rollback failed: ${rbErr?.message}`);
      }
    }

    const completedAt = new Date();
    const opLog = await DatabaseOperationLog.create({
      operationType: opts.mode === "full" ? "restore" : "import",
      mode: opts.mode,
      status: finalStatus,
      filename: opts.filename,
      startedAt,
      completedAt,
      durationMs: completedAt.getTime() - startedAt.getTime(),
      totalTablesProcessed: tableSummary.length,
      totalRecordsProcessed,
      successfulRecords,
      failedRecords: failedRecords + 1,
      skippedRecords,
      tableSummary,
      errors,
      warnings,
      actorId: opts.actor.id || undefined,
      actorName: opts.actor.name,
      actorRole: opts.actor.role,
    });

    return {
      success: false,
      operationLog: opLog.toObject(),
      safetyBackupFilename,
      error: err?.message || "Database import failed",
    };
  }
}

/**
 * Verifies a stored backup file's existence, SHA-256 checksum, and payload readability.
 */
export async function verifyBackupIntegrity(backupId: string, actor: BackupActor) {
  await connectToDatabase();
  const backup = await DatabaseBackup.findById(backupId);
  if (!backup) throw new Error("Backup record not found");

  const startedAt = new Date();
  let status: "verified" | "corrupted" = "verified";
  const errors: string[] = [];

  try {
    const filePath = resolveSafeBackupPath(backup.filename);
    const content = await fs.readFile(filePath, "utf8");
    const actualHash = computeSha256(content);
    if (backup.checksumSha256 && actualHash !== backup.checksumSha256) {
      status = "corrupted";
      errors.push("SHA-256 checksum mismatch: file may have been modified or corrupted.");
    } else if (backup.format !== "csv") {
      parseBackupContent(content);
    }
  } catch (err: any) {
    status = "corrupted";
    errors.push(err?.message || "Backup file unreadable or missing from storage");
  }

  backup.status = status;
  await backup.save();

  const completedAt = new Date();
  await DatabaseOperationLog.create({
    operationType: "verify",
    mode: "n/a",
    status: status === "verified" ? "completed" : "failed",
    filename: backup.filename,
    backupId: backup._id,
    startedAt,
    completedAt,
    durationMs: completedAt.getTime() - startedAt.getTime(),
    totalTablesProcessed: backup.collections.length,
    totalRecordsProcessed: backup.totalRecords,
    successfulRecords: status === "verified" ? backup.totalRecords : 0,
    failedRecords: status === "verified" ? 0 : 1,
    skippedRecords: 0,
    tableSummary: [],
    errors,
    warnings: [],
    actorId: actor.id || undefined,
    actorName: actor.name,
    actorRole: actor.role,
  });

  await AuditLog.create({
    action: "DB_BACKUP_VERIFY",
    module: "system",
    entityId: String(backup._id),
    summary: `Verified backup ${backup.filename}: ${status.toUpperCase()}`,
    actorId: actor.id || undefined,
    actorName: actor.name,
    actorRole: actor.role,
  });

  return { backup: backup.toObject(), valid: status === "verified", errors };
}

export async function readBackupFileSafe(filename: string): Promise<string> {
  const filePath = resolveSafeBackupPath(filename);
  return fs.readFile(filePath, "utf8");
}

export async function deleteBackupSafe(backupId: string, actor: BackupActor) {
  await connectToDatabase();
  const backup = await DatabaseBackup.findById(backupId);
  if (!backup) throw new Error("Backup not found");

  try {
    const filePath = resolveSafeBackupPath(backup.filename);
    await fs.unlink(filePath);
  } catch {
    // File may already be missing on disk; allow metadata cleanup
  }

  await DatabaseBackup.findByIdAndDelete(backupId);
  await DatabaseOperationLog.create({
    operationType: "delete",
    mode: "n/a",
    status: "completed",
    filename: backup.filename,
    startedAt: new Date(),
    completedAt: new Date(),
    durationMs: 0,
    totalTablesProcessed: backup.collections.length,
    totalRecordsProcessed: 0,
    successfulRecords: 0,
    failedRecords: 0,
    skippedRecords: 0,
    tableSummary: [],
    errors: [],
    warnings: [],
    actorId: actor.id || undefined,
    actorName: actor.name,
    actorRole: actor.role,
  });

  await AuditLog.create({
    action: "DB_BACKUP_DELETE",
    module: "system",
    entityId: backupId,
    summary: `Deleted backup ${backup.filename}`,
    actorId: actor.id || undefined,
    actorName: actor.name,
    actorRole: actor.role,
  });

  void path;
}
