import connectToDatabase from "@/lib/db";
import PaymentGatewayConfig from "@/models/PaymentGatewayConfig";

export interface ResolvedSSLCommerzConfig {
  enabled: boolean;
  environment: "sandbox" | "live";
  storeId: string;
  storePassword: string;
  apiBaseUrl: string;
  successUrl: string;
  failUrl: string;
  cancelUrl: string;
  ipnUrl: string;
}

export async function getSSLCommerzConfig(originUrl?: string): Promise<ResolvedSSLCommerzConfig> {
  await connectToDatabase();
  const doc = await PaymentGatewayConfig.findOne({ provider: "sslcommerz" }).lean();

  const envIsLive = process.env.SSLCOMMERZ_IS_LIVE === "true";
  const environment: "sandbox" | "live" = doc?.environment || (envIsLive ? "live" : "sandbox");
  const isLive = environment === "live";

  const storeId = isLive
    ? doc?.liveStoreId || process.env.SSLCOMMERZ_LIVE_STORE_ID || process.env.SSLCOMMERZ_STORE_ID || ""
    : doc?.sandboxStoreId || process.env.SSLCOMMERZ_SANDBOX_STORE_ID || process.env.SSLCOMMERZ_STORE_ID || "";

  const storePassword = isLive
    ? doc?.liveStorePassword || process.env.SSLCOMMERZ_LIVE_STORE_PASSWORD || process.env.SSLCOMMERZ_STORE_PASSWORD || ""
    : doc?.sandboxStorePassword || process.env.SSLCOMMERZ_SANDBOX_STORE_PASSWORD || process.env.SSLCOMMERZ_STORE_PASSWORD || "";

  const apiBaseUrl = (
    isLive
      ? doc?.liveApiBaseUrl || process.env.SSLCOMMERZ_LIVE_API_URL || "https://securepay.sslcommerz.com"
      : doc?.sandboxApiBaseUrl || process.env.SSLCOMMERZ_SANDBOX_API_URL || "https://sandbox.sslcommerz.com"
  ).replace(/\/$/, "");

  const baseAppUrl = (originUrl || process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");

  return {
    enabled: doc ? doc.enabled : true,
    environment,
    storeId,
    storePassword,
    apiBaseUrl,
    successUrl: doc?.successUrl || `${baseAppUrl}/api/payments/sslcommerz/success`,
    failUrl: doc?.failUrl || `${baseAppUrl}/api/payments/sslcommerz/fail`,
    cancelUrl: doc?.cancelUrl || `${baseAppUrl}/api/payments/sslcommerz/cancel`,
    ipnUrl: doc?.ipnUrl || `${baseAppUrl}/api/payments/sslcommerz/ipn`,
  };
}

export interface SSLCommerzInitInput {
  config: ResolvedSSLCommerzConfig;
  tranId: string;
  amount: number;
  currency?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  street: string;
  city: string;
  postalCode: string;
  country?: string;
  productNames: string;
  productCategory?: string;
  numItems?: number;
}

export async function initiateSSLCommerzSession(input: SSLCommerzInitInput) {
  const { config } = input;
  if (!config.enabled) {
    throw new Error("SSLCommerz payment gateway is currently disabled.");
  }
  if (!config.storeId || !config.storePassword) {
    throw new Error("SSLCommerz Store ID and Store Password are not configured.");
  }

  const params = new URLSearchParams({
    store_id: config.storeId,
    store_passwd: config.storePassword,
    total_amount: input.amount.toFixed(2),
    currency: input.currency || "BDT",
    tran_id: input.tranId,
    success_url: config.successUrl,
    fail_url: config.failUrl,
    cancel_url: config.cancelUrl,
    ipn_url: config.ipnUrl,
    shipping_method: "Courier",
    product_name: input.productNames.slice(0, 250) || "Aura Apparel Order",
    product_category: input.productCategory || "Apparel",
    product_profile: "physical-goods",
    num_of_item: String(input.numItems || 1),
    cus_name: input.customerName || "Customer",
    cus_email: input.customerEmail || "customer@example.com",
    cus_add1: input.street || "Dhaka",
    cus_city: input.city || "Dhaka",
    cus_postcode: input.postalCode || "1200",
    cus_country: input.country || "Bangladesh",
    cus_phone: input.customerPhone || "01700000000",
    ship_name: input.customerName || "Customer",
    ship_add1: input.street || "Dhaka",
    ship_city: input.city || "Dhaka",
    ship_postcode: input.postalCode || "1200",
    ship_country: input.country || "Bangladesh",
  });

  const response = await fetch(`${config.apiBaseUrl}/gwprocess/v4/api.php`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });

  if (!response.ok) {
    throw new Error(`SSLCommerz gateway returned HTTP ${response.status}`);
  }

  const data = await response.json();
  if (data.status !== "SUCCESS" || !data.GatewayPageURL) {
    throw new Error(data.failedreason || "Failed to create SSLCommerz payment session");
  }

  return {
    gatewayPageUrl: data.GatewayPageURL as string,
    sessionKey: (data.sessionkey as string) || "",
  };
}

export interface SSLCommerzValidationResult {
  valid: boolean;
  status: string;
  tranId: string;
  valId: string;
  bankTranId: string;
  amount: number;
  currency: string;
  cardType: string;
  cardIssuer: string;
  raw: Record<string, unknown>;
}

export function verifySSLCommerzPayloadMatch(
  payload: {
    status?: string;
    tran_id?: string;
    amount?: string | number;
    currency?: string;
  },
  expected: { tranId: string; amount: number; currency?: string }
): { ok: boolean; reason?: string } {
  const status = (payload.status || "").toUpperCase();
  if (status !== "VALID" && status !== "VALIDATED") {
    return { ok: false, reason: `Invalid transaction status: ${status || "UNKNOWN"}` };
  }
  if (payload.tran_id !== expected.tranId) {
    return { ok: false, reason: "Transaction ID mismatch" };
  }
  const paidAmount = Number(payload.amount || 0);
  if (Math.abs(paidAmount - expected.amount) > 0.5) {
    return {
      ok: false,
      reason: `Amount mismatch: expected ${expected.amount}, got ${paidAmount}`,
    };
  }
  const expectedCurrency = (expected.currency || "BDT").toUpperCase();
  const gotCurrency = (payload.currency || "BDT").toUpperCase();
  if (gotCurrency !== expectedCurrency) {
    return { ok: false, reason: `Currency mismatch: ${gotCurrency}` };
  }
  return { ok: true };
}

export async function validateSSLCommerzTransaction(
  config: ResolvedSSLCommerzConfig,
  valId: string,
  expected: { tranId: string; amount: number; currency?: string }
): Promise<SSLCommerzValidationResult> {
  if (!valId) {
    throw new Error("Missing SSLCommerz val_id");
  }

  const url = new URL(`${config.apiBaseUrl}/validator/api/validationserverAPI.php`);
  url.searchParams.set("val_id", valId);
  url.searchParams.set("store_id", config.storeId);
  url.searchParams.set("store_passwd", config.storePassword);
  url.searchParams.set("format", "json");

  const res = await fetch(url.toString(), { method: "GET", cache: "no-store" });
  if (!res.ok) {
    throw new Error(`SSLCommerz validation API returned HTTP ${res.status}`);
  }

  const data = await res.json();
  const check = verifySSLCommerzPayloadMatch(data, expected);

  return {
    valid: check.ok,
    status: String(data.status || ""),
    tranId: String(data.tran_id || ""),
    valId: String(data.val_id || valId),
    bankTranId: String(data.bank_tran_id || ""),
    amount: Number(data.amount || 0),
    currency: String(data.currency || "BDT"),
    cardType: String(data.card_type || ""),
    cardIssuer: String(data.card_issuer || ""),
    raw: data,
  };
}
