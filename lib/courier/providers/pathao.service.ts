import {
  getProviderConfig,
  updatePathaoTokens,
  updateProviderConnectionStatus,
} from "../config.service";
import { fetchWithTimeoutAndRetry, logCourierApiCall } from "../logger.service";

// Concurrent token refresh lock
let tokenRefreshPromise: Promise<string> | null = null;

// In-memory location cache (30 minutes TTL)
const LOCATION_TTL_MS = 30 * 60 * 1000;
const locationCache = new Map<string, { expiresAt: number; data: any }>();

function getCachedLocation<T>(key: string): T | null {
  const hit = locationCache.get(key);
  if (!hit || Date.now() > hit.expiresAt) return null;
  return hit.data as T;
}

function setCachedLocation(key: string, data: unknown) {
  locationCache.set(key, { expiresAt: Date.now() + LOCATION_TTL_MS, data });
}

export interface PathaoOrderPayload {
  store_id: number;
  merchant_order_id: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  recipient_city: number;
  recipient_zone: number;
  recipient_area?: number;
  delivery_type: 48 | 12; // 48 = Normal, 12 = On Demand
  item_type: 1 | 2; // 1 = Document, 2 = Parcel
  special_instruction?: string;
  item_quantity: number;
  item_weight: number;
  amount_to_collect: number;
  item_description?: string;
}

async function issueOrRefreshPathaoToken(forcePasswordGrant = false): Promise<string> {
  const config = await getProviderConfig("pathao");
  const { clientId, clientSecret, username, password, refreshToken } =
    config.credentials;

  if (!clientId || !clientSecret || !username || !password) {
    throw new Error("Pathao Courier credentials are not configured");
  }

  const baseUrl = config.apiUrl.replace(/\/+$/, "");
  const useRefresh = !forcePasswordGrant && Boolean(refreshToken);

  const body = useRefresh
    ? {
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "refresh_token",
        refresh_token: refreshToken,
      }
    : {
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "password",
        username,
        password,
      };

  const start = Date.now();
  const res = await fetchWithTimeoutAndRetry(
    `${baseUrl}/aladdin/api/v1/issue-token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    },
    { timeoutMs: 15000, retries: 1 }
  );

  const data = await res.json().catch(() => ({}));
  await logCourierApiCall({
    courierProvider: "pathao",
    endpoint: "/aladdin/api/v1/issue-token",
    method: "POST",
    requestPayload: { grant_type: body.grant_type },
    responseSummary: {
      token_type: data.token_type,
      expires_in: data.expires_in,
      has_access_token: Boolean(data.access_token),
    },
    httpStatus: res.status,
    success: res.ok && Boolean(data.access_token),
    errorMessage: res.ok ? "" : data.message || `HTTP ${res.status}`,
    duration: Date.now() - start,
  });

  if (!res.ok || !data.access_token) {
    // If refresh token expired/invalid, retry once with password grant
    if (useRefresh) {
      return issueOrRefreshPathaoToken(true);
    }
    throw new Error(data.message || "Pathao authentication failed");
  }

  const expiresInSec = Number(data.expires_in || 3600);
  const tokenExpiry = new Date(Date.now() + expiresInSec * 1000).toISOString();

  await updatePathaoTokens({
    accessToken: data.access_token,
    refreshToken: data.refresh_token || refreshToken || "",
    tokenExpiry,
  });

  return data.access_token as string;
}

export async function getValidPathaoToken(forceRefresh = false): Promise<{
  token: string;
  apiUrl: string;
  storeId: string;
}> {
  const config = await getProviderConfig("pathao");
  const { accessToken, tokenExpiry } = config.credentials;

  const isExpired =
    !tokenExpiry ||
    Number.isNaN(Date.parse(tokenExpiry)) ||
    Date.parse(tokenExpiry) - 60_000 <= Date.now();

  if (!forceRefresh && accessToken && !isExpired) {
    return { token: accessToken, apiUrl: config.apiUrl, storeId: config.storeId };
  }

  if (!tokenRefreshPromise) {
    tokenRefreshPromise = issueOrRefreshPathaoToken(forceRefresh).finally(() => {
      tokenRefreshPromise = null;
    });
  }

  const token = await tokenRefreshPromise;
  return { token, apiUrl: config.apiUrl, storeId: config.storeId };
}

async function pathaoRequest<T = any>(
  endpoint: string,
  options: {
    method?: "GET" | "POST";
    body?: unknown;
    orderId?: string;
    shipmentId?: string;
    timeoutMs?: number;
  } = {},
  retryOn401 = true
): Promise<{ status: number; data: T }> {
  const { token, apiUrl } = await getValidPathaoToken(false);
  const baseUrl = apiUrl.replace(/\/+$/, "");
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
          Authorization: `Bearer ${token}`,
        },
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      },
      { timeoutMs: options.timeoutMs ?? 15000, retries: method === "GET" ? 2 : 0 }
    );
    httpStatus = res.status;

    if (res.status === 401 && retryOn401) {
      await getValidPathaoToken(true);
      return pathaoRequest<T>(endpoint, options, false);
    }

    const text = await res.text();
    let parsed: any = {};
    try {
      parsed = text ? JSON.parse(text) : {};
    } catch {
      parsed = { raw: text };
    }

    await logCourierApiCall({
      courierProvider: "pathao",
      endpoint,
      method,
      orderId: options.orderId,
      shipmentId: options.shipmentId,
      requestPayload: options.body ?? null,
      responseSummary: parsed,
      httpStatus,
      success: res.ok,
      errorMessage: res.ok ? "" : parsed?.message || `HTTP ${httpStatus}`,
      duration: Date.now() - start,
    });

    if (!res.ok) {
      throw new Error(parsed?.message || `Pathao API error (HTTP ${httpStatus})`);
    }

    return { status: httpStatus, data: parsed as T };
  } catch (err: any) {
    if (httpStatus === 0) {
      await logCourierApiCall({
        courierProvider: "pathao",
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

export const pathaoService = {
  async testConnection() {
    try {
      const stores = await this.getStores();
      await updateProviderConnectionStatus(
        "pathao",
        "connected",
        `Connected • ${stores.length} store(s) available`
      );
      return {
        connected: true,
        storesCount: stores.length,
        stores,
        message: `Connected successfully. Found ${stores.length} store(s).`,
      };
    } catch (err: any) {
      await updateProviderConnectionStatus("pathao", "error", err.message || "Failed");
      return {
        connected: false,
        message: err.message || "Pathao connection failed",
      };
    }
  },

  async getStores() {
    const { data } = await pathaoRequest<any>("/aladdin/api/v1/stores");
    return Array.isArray(data?.data?.data)
      ? data.data.data
      : Array.isArray(data?.data)
      ? data.data
      : [];
  },

  async getCities() {
    const cached = getCachedLocation<any[]>("cities");
    if (cached) return cached;
    const { data } = await pathaoRequest<any>("/aladdin/api/v1/city-list");
    const list = Array.isArray(data?.data?.data) ? data.data.data : [];
    setCachedLocation("cities", list);
    return list;
  },

  async getZones(cityId: number) {
    const key = `zones:${cityId}`;
    const cached = getCachedLocation<any[]>(key);
    if (cached) return cached;
    const { data } = await pathaoRequest<any>(
      `/aladdin/api/v1/cities/${cityId}/zone-list`
    );
    const list = Array.isArray(data?.data?.data) ? data.data.data : [];
    setCachedLocation(key, list);
    return list;
  },

  async getAreas(zoneId: number) {
    const key = `areas:${zoneId}`;
    const cached = getCachedLocation<any[]>(key);
    if (cached) return cached;
    const { data } = await pathaoRequest<any>(
      `/aladdin/api/v1/zones/${zoneId}/area-list`
    );
    const list = Array.isArray(data?.data?.data) ? data.data.data : [];
    setCachedLocation(key, list);
    return list;
  },

  async calculatePrice(params: {
    storeId?: number;
    itemWeight: number;
    recipientCity: number;
    recipientZone: number;
    deliveryType?: 48 | 12;
    itemType?: 1 | 2;
  }) {
    const cfg = await getProviderConfig("pathao");
    const storeId = params.storeId || Number(cfg.storeId);
    if (!storeId) {
      throw new Error("Pathao Store ID is required to calculate delivery charge");
    }
    const { data } = await pathaoRequest<any>("/aladdin/api/v1/merchant/price-plan", {
      method: "POST",
      body: {
        store_id: storeId,
        item_type: params.itemType ?? 2,
        delivery_type: params.deliveryType ?? 48,
        item_weight: params.itemWeight || 0.5,
        recipient_city: params.recipientCity,
        recipient_zone: params.recipientZone,
      },
    });
    return data?.data || data;
  },

  async createOrder(payload: PathaoOrderPayload, meta?: { orderId?: string }) {
    const { data } = await pathaoRequest<any>("/aladdin/api/v1/orders", {
      method: "POST",
      body: {
        ...payload,
        amount_to_collect: Math.max(0, Math.round(payload.amount_to_collect)),
      },
      orderId: meta?.orderId,
      timeoutMs: 20000,
    });
    const d = data?.data || {};
    if (!d.consignment_id) {
      throw new Error(data?.message || "Pathao parcel creation failed");
    }
    return {
      consignmentId: String(d.consignment_id),
      trackingCode: String(d.consignment_id),
      merchantOrderId: String(d.merchant_order_id || payload.merchant_order_id),
      status: String(d.order_status || "Pending"),
      deliveryCharge: Number(d.delivery_fee ?? 0),
      raw: data,
    };
  },

  async bulkCreateOrders(orders: PathaoOrderPayload[]) {
    if (!orders.length) return { accepted: true, raw: {} };
    const { data } = await pathaoRequest<any>("/aladdin/api/v1/orders/bulk", {
      method: "POST",
      body: {
        orders: orders.map((o) => ({
          ...o,
          amount_to_collect: Math.max(0, Math.round(o.amount_to_collect)),
        })),
      },
      timeoutMs: 30000,
    });
    return data;
  },

  async getOrderInfo(consignmentId: string, meta?: { orderId?: string; shipmentId?: string }) {
    const { data } = await pathaoRequest<any>(
      `/aladdin/api/v1/orders/${encodeURIComponent(consignmentId)}/info`,
      meta
    );
    const d = data?.data || {};
    return {
      consignmentId: String(d.consignment_id || consignmentId),
      orderStatus: String(d.order_status || "unknown"),
      orderStatusSlug: String(d.order_status_slug || ""),
      updatedAt: d.updated_at || null,
      raw: data,
    };
  },
};
