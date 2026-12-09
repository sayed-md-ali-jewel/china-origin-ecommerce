import { getProviderConfig, updateProviderConnectionStatus } from "../config.service";
import { fetchWithTimeoutAndRetry, logCourierApiCall } from "../logger.service";

export interface SteadfastOrderPayload {
  invoice: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  cod_amount: number;
  note?: string;
  alternative_phone?: string;
  recipient_email?: string;
  item_description?: string;
  total_lot?: number;
  delivery_type?: 0 | 1; // 0 = home delivery, 1 = hub pickup
}

async function steadfastRequest<T = any>(
  endpoint: string,
  options: {
    method?: "GET" | "POST";
    body?: unknown;
    orderId?: string;
    shipmentId?: string;
    timeoutMs?: number;
  } = {}
): Promise<{ status: number; data: T }> {
  const config = await getProviderConfig("steadfast");
  const { apiKey, secretKey } = config.credentials;
  if (!apiKey || !secretKey) {
    throw new Error("Steadfast API Key and Secret Key are not configured");
  }

  const baseUrl = config.apiUrl.replace(/\/+$/, "");
  const method = options.method || "GET";
  const url = `${baseUrl}${endpoint}`;
  const start = Date.now();
  let httpStatus = 0;

  try {
    const res = await fetchWithTimeoutAndRetry(
      url,
      {
        method,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "Api-Key": apiKey,
          "Secret-Key": secretKey,
        },
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      },
      { timeoutMs: options.timeoutMs ?? 15000, retries: method === "GET" ? 2 : 0 }
    );
    httpStatus = res.status;
    const text = await res.text();
    let parsed: any = {};
    try {
      parsed = text ? JSON.parse(text) : {};
    } catch {
      parsed = { raw: text };
    }

    const ok = res.ok && (parsed.status === undefined || parsed.status === 200);
    await logCourierApiCall({
      courierProvider: "steadfast",
      endpoint,
      method,
      orderId: options.orderId,
      shipmentId: options.shipmentId,
      requestPayload: options.body ?? null,
      responseSummary: parsed,
      httpStatus,
      success: ok,
      errorMessage: ok ? "" : parsed?.message || `HTTP ${httpStatus}`,
      duration: Date.now() - start,
    });

    if (!ok) {
      throw new Error(parsed?.message || `Steadfast API error (HTTP ${httpStatus})`);
    }
    return { status: httpStatus, data: parsed as T };
  } catch (err: any) {
    if (httpStatus === 0) {
      await logCourierApiCall({
        courierProvider: "steadfast",
        endpoint,
        method,
        orderId: options.orderId,
        shipmentId: options.shipmentId,
        requestPayload: options.body ?? null,
        responseSummary: null,
        httpStatus: 0,
        success: false,
        errorMessage: err?.message || "Network/timeout error",
        duration: Date.now() - start,
      });
    }
    throw err;
  }
}

export const steadfastService = {
  async getBalance() {
    const { data } = await steadfastRequest<{ status: number; current_balance: number }>(
      "/get_balance"
    );
    return {
      currentBalance: Number(data.current_balance ?? 0),
      raw: data,
    };
  },

  async testConnection() {
    try {
      const balance = await this.getBalance();
      await updateProviderConnectionStatus(
        "steadfast",
        "connected",
        `Connected • Balance: ৳${balance.currentBalance}`
      );
      return {
        connected: true,
        currentBalance: balance.currentBalance,
        message: `Connected successfully. Current balance: ৳${balance.currentBalance}`,
      };
    } catch (err: any) {
      await updateProviderConnectionStatus("steadfast", "error", err.message || "Failed");
      return {
        connected: false,
        message: err.message || "Steadfast connection failed",
      };
    }
  },

  async createOrder(
    payload: SteadfastOrderPayload,
    meta?: { orderId?: string }
  ) {
    const cleanPayload: SteadfastOrderPayload = {
      ...payload,
      cod_amount: Math.max(0, Math.round(payload.cod_amount)),
    };

    try {
      const { data } = await steadfastRequest<any>("/create_order", {
        method: "POST",
        body: cleanPayload,
        orderId: meta?.orderId,
        timeoutMs: 20000,
      });
      const c = data.consignment || {};
      return {
        consignmentId: String(c.consignment_id || ""),
        trackingCode: String(c.tracking_code || ""),
        invoice: String(c.invoice || cleanPayload.invoice),
        status: String(c.status || "in_review"),
        deliveryCharge: Number(c.delivery_charge ?? 0),
        raw: data,
      };
    } catch (err: any) {
      // Timeout / network reconciliation by invoice before failing
      const msg = String(err?.message || "").toLowerCase();
      if (msg.includes("abort") || msg.includes("timeout") || msg.includes("network")) {
        try {
          const check = await this.getStatusByInvoice(cleanPayload.invoice, meta);
          if (check.raw?.consignment_id || check.deliveryStatus) {
            return {
              consignmentId: String(check.raw?.consignment_id || ""),
              trackingCode: String(check.raw?.tracking_code || ""),
              invoice: cleanPayload.invoice,
              status: String(check.deliveryStatus || "in_review"),
              deliveryCharge: 0,
              raw: check.raw,
            };
          }
        } catch {
          // Proceed with original error
        }
      }
      throw err;
    }
  },

  async bulkCreateOrders(items: SteadfastOrderPayload[]) {
    if (!items.length) return [];
    const normalized = items.slice(0, 500).map((it) => ({
      ...it,
      cod_amount: Math.max(0, Math.round(it.cod_amount)),
    }));
    const { data } = await steadfastRequest<any>("/create_order/bulk-order", {
      method: "POST",
      body: { data: JSON.stringify(normalized) },
      timeoutMs: 30000,
    });
    return Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
  },

  async getStatusByConsignmentId(consignmentId: string, meta?: { orderId?: string; shipmentId?: string }) {
    const { data } = await steadfastRequest<any>(
      `/status_by_cid/${encodeURIComponent(consignmentId)}`,
      meta
    );
    return {
      deliveryStatus: String(data.delivery_status || data.status || "unknown"),
      raw: data,
    };
  },

  async getStatusByInvoice(invoice: string, meta?: { orderId?: string; shipmentId?: string }) {
    const { data } = await steadfastRequest<any>(
      `/status_by_invoice/${encodeURIComponent(invoice)}`,
      meta
    );
    return {
      deliveryStatus: String(data.delivery_status || data.status || "unknown"),
      raw: data,
    };
  },

  async getStatusByTrackingCode(trackingCode: string, meta?: { orderId?: string; shipmentId?: string }) {
    const { data } = await steadfastRequest<any>(
      `/status_by_trackingcode/${encodeURIComponent(trackingCode)}`,
      meta
    );
    return {
      deliveryStatus: String(data.delivery_status || data.status || "unknown"),
      raw: data,
    };
  },

  async createReturnRequest(
    params: {
      consignmentId?: string;
      invoice?: string;
      trackingCode?: string;
      reason?: string;
    },
    meta?: { orderId?: string; shipmentId?: string }
  ) {
    const body: Record<string, string> = {};
    if (params.consignmentId) body.consignment_id = params.consignmentId;
    if (params.invoice) body.invoice = params.invoice;
    if (params.trackingCode) body.tracking_code = params.trackingCode;
    if (params.reason) body.reason = params.reason;

    const { data } = await steadfastRequest<any>("/create_return_request", {
      method: "POST",
      body,
      orderId: meta?.orderId,
      shipmentId: meta?.shipmentId,
    });
    return data;
  },

  async getReturnRequests() {
    const { data } = await steadfastRequest<any>("/get_return_requests");
    return Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
  },

  async getReturnRequest(id: string) {
    const { data } = await steadfastRequest<any>(
      `/get_return_request/${encodeURIComponent(id)}`
    );
    return data;
  },

  async getPayments() {
    const { data } = await steadfastRequest<any>("/payments");
    return Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
  },
};
