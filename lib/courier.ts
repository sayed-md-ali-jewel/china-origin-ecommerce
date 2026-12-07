import CourierConfig from "@/models/CourierConfig";

export async function getResolvedCourierConfig() {
  const doc = await CourierConfig.findOne({}).lean();
  return {
    steadfast: {
      enabled: doc?.steadfast?.enabled ?? Boolean(process.env.STEADFAST_API_KEY),
      apiKey: doc?.steadfast?.apiKey || process.env.STEADFAST_API_KEY || "",
      secretKey: doc?.steadfast?.secretKey || process.env.STEADFAST_SECRET_KEY || "",
      baseUrl: doc?.steadfast?.baseUrl || "https://portal.packzy.com/api/v1",
    },
    pathao: {
      enabled: doc?.pathao?.enabled ?? Boolean(process.env.PATHAO_CLIENT_ID),
      sandbox: doc?.pathao?.sandbox ?? true,
      clientId: doc?.pathao?.clientId || process.env.PATHAO_CLIENT_ID || "",
      clientSecret: doc?.pathao?.clientSecret || process.env.PATHAO_CLIENT_SECRET || "",
      username: doc?.pathao?.username || process.env.PATHAO_USERNAME || "",
      password: doc?.pathao?.password || process.env.PATHAO_PASSWORD || "",
      storeId: doc?.pathao?.storeId || process.env.PATHAO_STORE_ID || "",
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
  const { steadfast } = await getResolvedCourierConfig();
  if (!steadfast.apiKey || !steadfast.secretKey) {
    throw new Error("Steadfast API Key and Secret Key are not configured");
  }

  const res = await fetch(`${steadfast.baseUrl}/create_order`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Api-Key": steadfast.apiKey,
      "Secret-Key": steadfast.secretKey,
    },
    body: JSON.stringify({
      invoice: params.invoice,
      recipient_name: params.recipientName,
      recipient_phone: params.recipientPhone,
      recipient_address: params.recipientAddress,
      cod_amount: Math.max(0, Math.round(params.codAmount)),
      note: params.note || "",
    }),
  });

  const data = await res.json();
  if (!res.ok || data.status !== 200) {
    throw new Error(data.message || "Steadfast parcel creation failed");
  }

  return {
    consignmentId: String(data.consignment?.consignment_id || ""),
    trackingCode: String(data.consignment?.tracking_code || ""),
    status: String(data.consignment?.status || "in_review"),
    raw: data,
  };
}

export async function getSteadfastStatus(consignmentId: string) {
  const { steadfast } = await getResolvedCourierConfig();
  if (!steadfast.apiKey || !steadfast.secretKey) {
    throw new Error("Steadfast API credentials not configured");
  }

  const res = await fetch(`${steadfast.baseUrl}/status_by_cid/${consignmentId}`, {
    headers: {
      "Api-Key": steadfast.apiKey,
      "Secret-Key": steadfast.secretKey,
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Failed to fetch Steadfast status");
  }
  return String(data.delivery_status || data.status || "unknown");
}

function getPathaoBaseUrl(sandbox: boolean) {
  return sandbox ? "https://courier-api-sandbox.pathao.com" : "https://api-hermes.pathao.com";
}

export async function getPathaoAccessToken() {
  const { pathao } = await getResolvedCourierConfig();
  if (!pathao.clientId || !pathao.clientSecret || !pathao.username || !pathao.password) {
    throw new Error("Pathao Courier credentials are not configured");
  }

  const res = await fetch(`${getPathaoBaseUrl(pathao.sandbox)}/aladdin/api/v1/issue-token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      client_id: pathao.clientId,
      client_secret: pathao.clientSecret,
      username: pathao.username,
      password: pathao.password,
      grant_type: "password",
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(data.message || "Pathao authentication failed");
  }

  return { token: data.access_token as string, pathao };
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
  const { token, pathao } = await getPathaoAccessToken();
  if (!pathao.storeId) {
    throw new Error("Pathao Store ID is required");
  }

  const res = await fetch(`${getPathaoBaseUrl(pathao.sandbox)}/aladdin/api/v1/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      store_id: Number(pathao.storeId),
      merchant_order_id: params.merchantOrderId,
      recipient_name: params.recipientName,
      recipient_phone: params.recipientPhone,
      recipient_address: params.recipientAddress,
      recipient_city: params.recipientCity || 1,
      recipient_zone: params.recipientZone || 1,
      delivery_type: 48, // Normal Delivery
      item_type: 2, // Parcel
      item_quantity: params.itemQuantity || 1,
      item_weight: params.itemWeight || 0.5,
      amount_to_collect: Math.max(0, Math.round(params.amountToCollect)),
      item_description: params.itemDescription || "Apparel Order",
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.data?.consignment_id) {
    throw new Error(data.message || "Pathao parcel creation failed");
  }

  return {
    consignmentId: String(data.data.consignment_id),
    trackingCode: String(data.data.consignment_id),
    status: String(data.data.order_status || "Pending"),
    raw: data,
  };
}

export async function getPathaoStatus(consignmentId: string) {
  const { token, pathao } = await getPathaoAccessToken();
  const res = await fetch(
    `${getPathaoBaseUrl(pathao.sandbox)}/aladdin/api/v1/orders/${consignmentId}/info`,
    {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Failed to fetch Pathao status");
  }
  return String(data.data?.order_status || "unknown");
}
