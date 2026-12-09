import mongoose, { Schema, Model } from "mongoose";

export interface ICourierConfigDoc {
  _id: string;
  provider?: "steadfast" | "pathao";
  apiUrl?: string;
  sandbox?: boolean;
  encryptedCredentials?: string;
  storeId?: string;
  isActive: boolean;
  connectionStatus: "connected" | "disconnected" | "error" | "untested";
  connectionMessage?: string;
  autoBooking: boolean;
  autoStatusSync: boolean;
  lastConnectionTest?: Date | null;
  lastSyncAt?: Date | null;
  // Legacy single-document subfields kept for backward-compatible migration
  steadfast?: {
    enabled?: boolean;
    apiKey?: string;
    secretKey?: string;
    baseUrl?: string;
  };
  pathao?: {
    enabled?: boolean;
    sandbox?: boolean;
    clientId?: string;
    clientSecret?: string;
    username?: string;
    password?: string;
    storeId?: string;
  };
  createdAt?: Date;
  updatedAt?: Date;
}

const CourierConfigSchema = new Schema<ICourierConfigDoc>(
  {
    provider: {
      type: String,
      enum: ["steadfast", "pathao"],
      sparse: true,
      unique: true,
    },
    apiUrl: { type: String, default: "" },
    sandbox: { type: Boolean, default: false },
    encryptedCredentials: { type: String, default: "" },
    storeId: { type: String, default: "" },
    isActive: { type: Boolean, default: false },
    connectionStatus: {
      type: String,
      enum: ["connected", "disconnected", "error", "untested"],
      default: "untested",
    },
    connectionMessage: { type: String, default: "" },
    autoBooking: { type: Boolean, default: false },
    autoStatusSync: { type: Boolean, default: true },
    lastConnectionTest: { type: Date, default: null },
    lastSyncAt: { type: Date, default: null },
    steadfast: { type: Schema.Types.Mixed, default: undefined },
    pathao: { type: Schema.Types.Mixed, default: undefined },
  },
  { timestamps: true }
);

if (process.env.NODE_ENV !== "production" && mongoose.models.CourierConfig) {
  delete mongoose.models.CourierConfig;
}

const CourierConfig: Model<ICourierConfigDoc> =
  mongoose.models.CourierConfig ||
  mongoose.model<ICourierConfigDoc>("CourierConfig", CourierConfigSchema);

export default CourierConfig;
