import mongoose, { Schema, Model } from "mongoose";

export interface IAuditLog {
  _id: string;
  action: string;
  module: "sales" | "inventory" | "wholesale" | "users" | "system";
  entityId?: string;
  summary: string;
  actorId?: mongoose.Types.ObjectId | string;
  actorName: string;
  actorRole: string;
  metadata?: Record<string, any>;
  createdAt?: Date | string;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    action: { type: String, required: true },
    module: {
      type: String,
      enum: ["sales", "inventory", "wholesale", "users", "system"],
      required: true,
      index: true,
    },
    entityId: { type: String, default: "" },
    summary: { type: String, required: true },
    actorId: { type: Schema.Types.ObjectId, ref: "User", required: false },
    actorName: { type: String, default: "System" },
    actorRole: { type: String, default: "admin" },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

const AuditLog: Model<IAuditLog> =
  mongoose.models.AuditLog || mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);

export default AuditLog;
