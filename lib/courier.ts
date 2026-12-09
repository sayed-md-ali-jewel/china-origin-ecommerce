import { getProviderConfig } from "./courier/config.service";
import { steadfastService } from "./courier/providers/steadfast.service";
import { getValidPathaoToken, pathaoService } from "./courier/providers/pathao.service";

export async function getResolvedCourierConfig() {
  const [sf, pt] = await Promise.all([
    getProviderConfig("steadfast"),
    getProviderConfig("pathao"),
  ]);
  return {
    steadfast: {
      enabled: sf.isActive,
      apiKey: sf.credentials.apiKey,
      secretKey: sf.credentials.secretKey,
      baseUrl: sf.apiUrl,
    },
    pathao: {
      enabled: pt.isActive,
      sandbox: pt.sandbox,
      clientId: pt.credentials.clientId,
      clientSecret: pt.credentials.clientSecret,
      username: pt.credentials.username,
      password: pt.credentials.password,
      storeId: pt.storeId,
    },
  };
}

export async function createSteadfastParcel(params: {
  invoice: string;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  codAmount: number;
  note?: string;
}) {
  return steadfastService.createOrder({
    invoice: params.invoice,
    recipient_name: params.recipientName,
    recipient_phone: params.recipientPhone,
    recipient_address: params.recipientAddress,
    cod_amount: params.codAmount,
    note: params.note,
  });
}

export async function getSteadfastStatus(consignmentId: string) {
  const res = await steadfastService.getStatusByConsignmentId(consignmentId);
  return res.deliveryStatus;
}

export async function getPathaoAccessToken() {
  const { token } = await getValidPathaoToken();
  const { pathao } = await getResolvedCourierConfig();
  return { token, pathao };
}

export async function createPathaoParcel(params: {
  merchantOrderId: string;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  recipientCity?: number;
  recipientZone?: number;
  amountToCollect: number;
  itemQuantity?: number;
  itemWeight?: number;
  itemDescription?: string;
}) {
  const pt = await getProviderConfig("pathao");
  if (!pt.storeId) throw new Error("Pathao Store ID is required");
  return pathaoService.createOrder({
    store_id: Number(pt.storeId),
    merchant_order_id: params.merchantOrderId,
    recipient_name: params.recipientName,
    recipient_phone: params.recipientPhone,
    recipient_address: params.recipientAddress,
    recipient_city: params.recipientCity || 1,
    recipient_zone: params.recipientZone || 1,
    delivery_type: 48,
    item_type: 2,
    item_quantity: params.itemQuantity || 1,
    item_weight: params.itemWeight || 0.5,
    amount_to_collect: params.amountToCollect,
    item_description: params.itemDescription || "Apparel Order",
  });
}

export async function getPathaoStatus(consignmentId: string) {
  const res = await pathaoService.getOrderInfo(consignmentId);
  return res.orderStatus;
}
