import connectToDatabase from "@/lib/db";
import CourierApiLog from "@/models/CourierApiLog";
import type { CourierProviderName } from "./constants";
import { sanitizeLogPayload } from "./crypto";

export async function logCourierApiCall(params: {
  courierProvider: CourierProviderName;
  endpoint: string;
  method: string;
  orderId?: string;
  shipmentId?: string;
  requestPayload?: unknown;
  responseSummary?: unknown;
  httpStatus: number;
  success: boolean;
  errorMessage?: string;
  duration: number;
}) {
  try {
    await connectToDatabase();
    await CourierApiLog.create({
      courierProvider: params.courierProvider,
      endpoint: params.endpoint,
      method: params.method.toUpperCase(),
      orderId: params.orderId || undefined,
      shipmentId: params.shipmentId || undefined,
      requestPayload: sanitizeLogPayload(params.requestPayload),
      responseSummary: sanitizeLogPayload(params.responseSummary),
      httpStatus: params.httpStatus,
      success: params.success,
      errorMessage: params.errorMessage || "",
      duration: Math.max(0, Math.round(params.duration)),
      createdAt: new Date(),
    });
  } catch {
    // Logging should never crash primary courier workflows
  }
}

export async function fetchWithTimeoutAndRetry(
  url: string,
  init: RequestInit,
  options: { timeoutMs?: number; retries?: number } = {}
): Promise<Response> {
  const { timeoutMs = 15000, retries = 2 } = options;
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      clearTimeout(timer);

      // Retry on 429 Too Many Requests or 5xx transient errors
      if ((res.status === 429 || res.status >= 500) && attempt < retries) {
        const delayMs = Math.min(2000, 300 * Math.pow(2, attempt));
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      return res;
    } catch (err: any) {
      clearTimeout(timer);
      lastError = err;
      if (attempt < retries) {
        const delayMs = Math.min(2000, 300 * Math.pow(2, attempt));
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Network request to courier API failed");
}
