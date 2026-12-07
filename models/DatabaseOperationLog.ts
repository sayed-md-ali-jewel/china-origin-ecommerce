import mongoose, { Schema, Model } from "mongoose";

export interface ITableOperationSummary {
  collection: string;
  processed: number;
  inserted: number;
  updated: number;
  skipped: number;
  failed: number;
}

export interface IDatabaseOperationLog {
  _id: string;
  operationType: "export" | "import" | "restore" | "safety_backup" | "delete" | "verify";
  mode: "full" | "merge" | "selective" | "data_only" | "schema_only" | "n/a";
  status: "running" | "completed" | "failed" | "rolled_back";
  filename: string;
  backupId?: mongoose.Types.ObjectId | string;
  startedAt: Date | string;
  completedAt?: Date | string;
  durationMs: number;
  totalTablesProcessed: number;
  totalRecordsProcessed: number;
  successfulRecords: number;
  failedRecords: number;
  skippedRecords: number;
  tableSummary: ITableOperationSummary[];
  errors: string[];
  warnings: string[];
  actorId?: mongoose.Types.ObjectId | string;
  actorName: string;
  actorRole: string;
  createdAt?: Date | string;
}

const DatabaseOperationLogSchema = new Schema<IDatabaseOperationLog>(
  {
    operationType: {
      type: String,
      enum: ["export", "import", "restore", "safety_backup", "delete", "verify"],
      required: true,
      index: true,
    },
    mode: {
      type: String,
      enum: ["full", "merge", "selective", "data_only", "schema_only", "n/a"],
      default: "n/a",
    },
    status: {
      type: String,
      enum: ["running", "completed", "failed", "rolled_back"],
      default: "running",
      index: true,
    },
    filename: { type: String, default: "" },
    backupId: { type: Schema.Types.ObjectId, ref: "DatabaseBackup", required: false },
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, required: false },
    durationMs: { type: Number, default: 0 },
    totalTablesProcessed: { type: Number, default: 0 },
    totalRecordsProcessed: { type: Number, default: 0 },
    successfulRecords: { type: Number, default: 0 },
    failedRecords: { type: Number, default: 0 },
    skippedRecords: { type: Number, default: 0 },
    tableSummary: { type: Schema.Types.Mixed, default: [] },
    errors: [{ type: String }],
    warnings: [{ type: String }],
    actorId: { type: Schema.Types.ObjectId, ref: "User", required: false },
    actorName: { type: String, default: "System" },
    actorRole: { type: String, default: "admin" },
  },
  { timestamps: true }
);

const DatabaseOperationLog: Model<IDatabaseOperationLog> =
  mongoose.models.DatabaseOperationLog ||
  mongoose.model<IDatabaseOperationLog>("DatabaseOperationLog", DatabaseOperationLogSchema);

export default DatabaseOperationLog;
