import mongoose, { Schema, Model } from "mongoose";

export interface IDatabaseBackup {
  _id: string;
  name: string;
  filename: string;
  backupType: "full" | "selective" | "data_only" | "schema_only" | "safety_pre_restore";
  format: "json" | "ndjson" | "csv";
  databaseType: "mongodb";
  fileSizeBytes: number;
  checksumSha256: string;
  encrypted: boolean;
  collections: string[];
  collectionCounts: Record<string, number>;
  totalRecords: number;
  status: "completed" | "failed" | "verified" | "corrupted";
  appVersion: string;
  schemaVersion: string;
  createdBy?: mongoose.Types.ObjectId | string;
  createdByName: string;
  notes?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

const DatabaseBackupSchema = new Schema<IDatabaseBackup>(
  {
    name: { type: String, required: true },
    filename: { type: String, required: true, unique: true },
    backupType: {
      type: String,
      enum: ["full", "selective", "data_only", "schema_only", "safety_pre_restore"],
      required: true,
      index: true,
    },
    format: {
      type: String,
      enum: ["json", "ndjson", "csv"],
      default: "json",
    },
    databaseType: { type: String, default: "mongodb" },
    fileSizeBytes: { type: Number, default: 0 },
    checksumSha256: { type: String, default: "" },
    encrypted: { type: Boolean, default: false },
    collections: [{ type: String }],
    collectionCounts: { type: Schema.Types.Mixed, default: {} },
    totalRecords: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["completed", "failed", "verified", "corrupted"],
      default: "completed",
      index: true,
    },
    appVersion: { type: String, default: "1.0.0" },
    schemaVersion: { type: String, default: "2026.12.1" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: false },
    createdByName: { type: String, default: "Admin" },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

const DatabaseBackup: Model<IDatabaseBackup> =
  mongoose.models.DatabaseBackup ||
  mongoose.model<IDatabaseBackup>("DatabaseBackup", DatabaseBackupSchema);

export default DatabaseBackup;
