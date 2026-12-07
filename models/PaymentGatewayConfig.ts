import mongoose, { Schema, Model } from "mongoose";

export interface IPaymentGatewayConfig {
  provider: "sslcommerz";
  enabled: boolean;
  environment: "sandbox" | "live";
  sandboxStoreId: string;
  sandboxStorePassword: string;
  liveStoreId: string;
  liveStorePassword: string;
  sandboxApiBaseUrl: string;
  liveApiBaseUrl: string;
  successUrl: string;
  failUrl: string;
  cancelUrl: string;
  ipnUrl: string;
  updatedAt?: Date;
}

const PaymentGatewayConfigSchema = new Schema<IPaymentGatewayConfig>(
  {
    provider: { type: String, required: true, unique: true, default: "sslcommerz" },
    enabled: { type: Boolean, default: true },
    environment: { type: String, enum: ["sandbox", "live"], default: "sandbox" },
    sandboxStoreId: { type: String, default: "" },
    sandboxStorePassword: { type: String, default: "" },
    liveStoreId: { type: String, default: "" },
    liveStorePassword: { type: String, default: "" },
    sandboxApiBaseUrl: { type: String, default: "https://sandbox.sslcommerz.com" },
    liveApiBaseUrl: { type: String, default: "https://securepay.sslcommerz.com" },
    successUrl: { type: String, default: "" },
    failUrl: { type: String, default: "" },
    cancelUrl: { type: String, default: "" },
    ipnUrl: { type: String, default: "" },
  },
  { timestamps: true }
);

const PaymentGatewayConfig: Model<IPaymentGatewayConfig> =
  mongoose.models.PaymentGatewayConfig ||
  mongoose.model<IPaymentGatewayConfig>("PaymentGatewayConfig", PaymentGatewayConfigSchema);

export default PaymentGatewayConfig;
