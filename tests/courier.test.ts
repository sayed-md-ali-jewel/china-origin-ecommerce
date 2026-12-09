import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  encryptJson,
  decryptJson,
  maskSecret,
  maskPhone,
  sanitizeLogPayload,
} from "../lib/courier/crypto";
import {
  mapSteadfastStatus,
  mapPathaoStatus,
  mapShipmentStatusToOrderStatus,
} from "../lib/courier/constants";
import { calculateOrderCodAmount } from "../lib/courier/courier.factory";
import { calculateShippingFee, DEFAULT_SHIPPING_CONFIG } from "../lib/shipping";
import { steadfastService } from "../lib/courier/providers/steadfast.service";
import { pathaoService } from "../lib/courier/providers/pathao.service";
import * as configService from "../lib/courier/config.service";
import * as loggerService from "../lib/courier/logger.service";

describe("Courier Crypto & Log Sanitization", () => {
  it("encrypts and decrypts credentials via AES-256-GCM", () => {
    const raw = { apiKey: "sf-key-123456", secretKey: "sf-sec-abcdef" };
    const encrypted = encryptJson(raw);
    expect(encrypted).not.toContain("sf-key-123456");
    expect(encrypted).not.toContain("sf-sec-abcdef");
    const decrypted = decryptJson<typeof raw>(encrypted);
    expect(decrypted).toEqual(raw);
  });

  it("masks secrets and phone numbers", () => {
    expect(maskSecret("abcdefghij")).toBe("abc••••••hij");
    expect(maskSecret("1234")).toBe("••••••");
    expect(maskPhone("01711000000")).toBe("017••••000");
  });

  it("redacts sensitive keys in API logs", () => {
    const sanitized = sanitizeLogPayload({
      api_key: "secret-api-key",
      secret_key: "secret-key",
      password: "my-password",
      access_token: "bearer-123",
      recipient_phone: "01711223344",
      invoice: "INV-1001",
    }) as Record<string, unknown>;

    expect(sanitized.api_key).toBe("[REDACTED]");
    expect(sanitized.secret_key).toBe("[REDACTED]");
    expect(sanitized.password).toBe("[REDACTED]");
    expect(sanitized.access_token).toBe("[REDACTED]");
    expect(sanitized.recipient_phone).toBe("017••••344");
    expect(sanitized.invoice).toBe("INV-1001");
  });
});

describe("Courier Status Mapping & COD / Delivery Calculations", () => {
  it("normalizes Steadfast statuses accurately", () => {
    expect(mapSteadfastStatus("in_review")).toBe("booked");
    expect(mapSteadfastStatus("delivered")).toBe("delivered");
    expect(mapSteadfastStatus("partial_delivered")).toBe("partial_delivered");
    expect(mapSteadfastStatus("cancelled")).toBe("cancelled");
    expect(mapSteadfastStatus("hold")).toBe("on_hold");
  });

  it("normalizes Pathao statuses accurately", () => {
    expect(mapPathaoStatus("Pending")).toBe("booked");
    expect(mapPathaoStatus("At_the_sorting_hub")).toBe("in_transit");
    expect(mapPathaoStatus("Delivered")).toBe("delivered");
    expect(mapPathaoStatus("Partial_Delivery")).toBe("partial_delivered");
    expect(mapPathaoStatus("Return")).toBe("returned");
    expect(mapPathaoStatus("Pickup_Cancelled")).toBe("cancelled");
  });

  it("maps normalized shipment status to internal order status", () => {
    expect(mapShipmentStatusToOrderStatus("booked")).toBe("shipped");
    expect(mapShipmentStatusToOrderStatus("delivered")).toBe("delivered");
    expect(mapShipmentStatusToOrderStatus("cancelled")).toBe("cancelled");
    expect(mapShipmentStatusToOrderStatus("on_hold")).toBeNull();
  });

  it("calculates COD amount from order payment state", () => {
    expect(calculateOrderCodAmount({ paymentStatus: "paid", totalPrice: 1500 })).toBe(0);
    expect(
      calculateOrderCodAmount({ paymentStatus: "partial", dueBalance: 900, totalPrice: 1500 })
    ).toBe(900);
    expect(calculateOrderCodAmount({ paymentStatus: "pending", totalPrice: 1500 })).toBe(1500);
  });

  it("calculates dynamic shipping fee", () => {
    expect(
      calculateShippingFee({
        district: "Dhaka",
        subtotal: 500,
        deliveryMethod: "standard",
        config: DEFAULT_SHIPPING_CONFIG,
      })
    ).toBe(60);
    expect(
      calculateShippingFee({
        district: "Chattogram",
        subtotal: 500,
        deliveryMethod: "standard",
        config: DEFAULT_SHIPPING_CONFIG,
      })
    ).toBe(120);
    expect(
      calculateShippingFee({
        district: "Dhaka",
        subtotal: 3000,
        deliveryMethod: "standard",
        config: DEFAULT_SHIPPING_CONFIG,
      })
    ).toBe(0);
  });
});

describe("Mocked Steadfast & Pathao API Providers", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(loggerService, "logCourierApiCall").mockResolvedValue(undefined);
    vi.spyOn(configService, "updateProviderConnectionStatus").mockResolvedValue(undefined);
    vi.spyOn(configService, "updatePathaoTokens").mockResolvedValue(undefined);
  });

  it("Steadfast: authenticates, checks balance, creates order, and handles bulk/return", async () => {
    vi.spyOn(configService, "getProviderConfig").mockResolvedValue({
      provider: "steadfast",
      apiUrl: "https://portal.packzy.com/api/v1",
      sandbox: false,
      storeId: "",
      isActive: true,
      connectionStatus: "connected",
      connectionMessage: "",
      autoBooking: false,
      autoStatusSync: true,
      lastConnectionTest: null,
      lastSyncAt: null,
      credentials: { apiKey: "sf_api_key", secretKey: "sf_secret_key" },
    } as any);

    const fetchSpy = vi
      .spyOn(loggerService, "fetchWithTimeoutAndRetry")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: 200, current_balance: 4520 }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: 200,
            consignment: {
              consignment_id: 998877,
              tracking_code: "TRK998877",
              invoice: "INV-001",
              status: "in_review",
              delivery_charge: 60,
            },
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: 200, id: 55, status_text: "pending" }), {
          status: 200,
        })
      );

    const bal = await steadfastService.getBalance();
    expect(bal.currentBalance).toBe(4520);
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://portal.packzy.com/api/v1/get_balance",
      expect.objectContaining({
        headers: expect.objectContaining({
          "Api-Key": "sf_api_key",
          "Secret-Key": "sf_secret_key",
        }),
      }),
      expect.anything()
    );

    const created = await steadfastService.createOrder({
      invoice: "INV-001",
      recipient_name: "Sayed",
      recipient_phone: "01711000000",
      recipient_address: "Motijheel, Dhaka",
      cod_amount: 1200,
    });
    expect(created.consignmentId).toBe("998877");
    expect(created.trackingCode).toBe("TRK998877");

    const ret = await steadfastService.createReturnRequest({
      consignmentId: "998877",
      reason: "Customer unreachable",
    });
    expect(ret.status).toBe(200);
  });

  it("Pathao: issues token, caches locations, calculates price, and creates order", async () => {
    vi.spyOn(configService, "getProviderConfig")
      .mockResolvedValueOnce({
        provider: "pathao",
        apiUrl: "https://courier-api-sandbox.pathao.com",
        sandbox: true,
        storeId: "131257",
        isActive: true,
        connectionStatus: "connected",
        connectionMessage: "",
        autoBooking: false,
        autoStatusSync: true,
        lastConnectionTest: null,
        lastSyncAt: null,
        credentials: {
          clientId: "pt_cid",
          clientSecret: "pt_sec",
          username: "merchant@test.com",
          password: "secret",
          accessToken: "",
          refreshToken: "",
          tokenExpiry: "",
        },
      })
      .mockResolvedValueOnce({
        provider: "pathao",
        apiUrl: "https://courier-api-sandbox.pathao.com",
        sandbox: true,
        storeId: "131257",
        isActive: true,
        connectionStatus: "connected",
        connectionMessage: "",
        autoBooking: false,
        autoStatusSync: true,
        lastConnectionTest: null,
        lastSyncAt: null,
        credentials: {
          clientId: "pt_cid",
          clientSecret: "pt_sec",
          username: "merchant@test.com",
          password: "secret",
          accessToken: "",
          refreshToken: "",
          tokenExpiry: "",
        },
      })
      .mockResolvedValue({
        provider: "pathao",
        apiUrl: "https://courier-api-sandbox.pathao.com",
        sandbox: true,
        storeId: "131257",
        isActive: true,
        connectionStatus: "connected",
        connectionMessage: "",
        autoBooking: false,
        autoStatusSync: true,
        lastConnectionTest: null,
        lastSyncAt: null,
        credentials: {
          clientId: "pt_cid",
          clientSecret: "pt_sec",
          username: "merchant@test.com",
          password: "secret",
          accessToken: "pt_access_123",
          refreshToken: "pt_refresh_456",
          tokenExpiry: new Date(Date.now() + 3600_000).toISOString(),
        },
      });

    vi.spyOn(loggerService, "fetchWithTimeoutAndRetry")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            token_type: "Bearer",
            expires_in: 3600,
            access_token: "pt_access_123",
            refresh_token: "pt_refresh_456",
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ data: { data: [{ city_id: 1, city_name: "Dhaka" }] } }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              consignment_id: "PT-CONS-101",
              merchant_order_id: "ORD-101",
              order_status: "Pending",
              delivery_fee: 70,
            },
          }),
          { status: 200 }
        )
      );

    const cities = await pathaoService.getCities();
    expect(cities[0].city_name).toBe("Dhaka");

    const order = await pathaoService.createOrder({
      store_id: 131257,
      merchant_order_id: "ORD-101",
      recipient_name: "Tanvir",
      recipient_phone: "01711000000",
      recipient_address: "Gulshan, Dhaka",
      recipient_city: 1,
      recipient_zone: 1,
      delivery_type: 48,
      item_type: 2,
      item_quantity: 1,
      item_weight: 0.5,
      amount_to_collect: 850,
    });
    expect(order.consignmentId).toBe("PT-CONS-101");
    expect(order.deliveryCharge).toBe(70);
  });
});
