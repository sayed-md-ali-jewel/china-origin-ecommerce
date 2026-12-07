import mongoose, { Schema, Model } from "mongoose";

export interface ICourierConfig {
  _id: string;
  steadfast: {
    enabled: boolean;
    apiKey: string;
    secretKey: string;
    baseUrl: string;
  };
  pathao: {
    enabled: boolean;
    sandbox: boolean;
    clientId: string;
    clientSecret: string;
    username: string;
    password: string;
    storeId: string;
  };
  updatedAt?: Date | string;
}

const CourierConfigSchema = new Schema<ICourierConfig>(
  {
    steadfast: {
      enabled: { type: Boolean, default: false },
      apiKey: { type: String, default: "" },
      secretKey: { type: String, default: "" },
      baseUrl: { type: String, default: "https://portal.packzy.com/api/v1" },
    },
    pathao: {
      enabled: { type: Boolean, default: false },
      sandbox: { type: Boolean, default: true },
      clientId: { type: String, default: "" },
      clientSecret: { type: String, default: "" },
      username: { type: String, default: "" },
      password: { type: String, default: "" },
      storeId: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

const CourierConfig: Model<ICourierConfig> =
  mongoose.models.CourierConfig ||
  mongoose.model<ICourierConfig>("CourierConfig", CourierConfigSchema);

export default CourierConfig;
