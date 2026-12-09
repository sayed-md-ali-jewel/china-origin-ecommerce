import connectToDatabase from "@/lib/db";
import CourierConfig, { ICourierConfigDoc } from "@/models/CourierConfig";
import { COURIER_DEFAULT_URLS, CourierProviderName } from "./constants";
import { decryptJson, encryptJson, maskSecret } from "./crypto";

export interface SteadfastCredentials {
  apiKey: string;
  secretKey: string;
}

export interface PathaoCredentials {
  clientId: string;
  clientSecret: string;
  username: string;
  password: string;
  accessToken?: string;
  refreshToken?: string;
  tokenExpiry?: string; // ISO string
}

export interface ResolvedProviderConfig<T> {
  provider: CourierProviderName;
  apiUrl: string;
  sandbox: boolean;
  storeId: string;
  isActive: boolean;
  connectionStatus: "connected" | "disconnected" | "error" | "untested";
  connectionMessage: string;
  autoBooking: boolean;
  autoStatusSync: boolean;
  lastConnectionTest: Date | null;
  lastSyncAt: Date | null;
  credentials: T;
}

export async function getProviderConfig(
  provider: "steadfast"
): Promise<ResolvedProviderConfig<SteadfastCredentials>>;
export async function getProviderConfig(
  provider: "pathao"
): Promise<ResolvedProviderConfig<PathaoCredentials>>;
export async function getProviderConfig(
  provider: CourierProviderName
): Promise<ResolvedProviderConfig<SteadfastCredentials | PathaoCredentials>> {
  await connectToDatabase();
  const doc = await CourierConfig.findOne({ provider }).lean();
  const legacy = !doc ? await CourierConfig.findOne({ provider: { $exists: false } }).lean() : null;

  if (provider === "steadfast") {
    const decrypted = decryptJson<SteadfastCredentials>(doc?.encryptedCredentials);
    const creds: SteadfastCredentials = {
      apiKey:
        decrypted?.apiKey ||
        legacy?.steadfast?.apiKey ||
        process.env.STEADFAST_API_KEY ||
        "",
      secretKey:
        decrypted?.secretKey ||
        legacy?.steadfast?.secretKey ||
        process.env.STEADFAST_SECRET_KEY ||
        "",
    };
    return {
      provider: "steadfast",
      apiUrl:
        doc?.apiUrl ||
        legacy?.steadfast?.baseUrl ||
        process.env.STEADFAST_BASE_URL ||
        COURIER_DEFAULT_URLS.steadfast,
      sandbox: false,
      storeId: doc?.storeId || "",
      isActive:
        doc?.isActive ?? legacy?.steadfast?.enabled ?? Boolean(creds.apiKey && creds.secretKey),
      connectionStatus: doc?.connectionStatus || "untested",
      connectionMessage: doc?.connectionMessage || "",
      autoBooking: doc?.autoBooking ?? false,
      autoStatusSync: doc?.autoStatusSync ?? true,
      lastConnectionTest: doc?.lastConnectionTest || null,
      lastSyncAt: doc?.lastSyncAt || null,
      credentials: creds,
    };
  }

  const decrypted = decryptJson<PathaoCredentials>(doc?.encryptedCredentials);
  const sandbox = doc?.sandbox ?? legacy?.pathao?.sandbox ?? true;
  const creds: PathaoCredentials = {
    clientId:
      decrypted?.clientId ||
      legacy?.pathao?.clientId ||
      process.env.PATHAO_CLIENT_ID ||
      "",
    clientSecret:
      decrypted?.clientSecret ||
      legacy?.pathao?.clientSecret ||
      process.env.PATHAO_CLIENT_SECRET ||
      "",
    username:
      decrypted?.username ||
      legacy?.pathao?.username ||
      process.env.PATHAO_USERNAME ||
      "",
    password:
      decrypted?.password ||
      legacy?.pathao?.password ||
      process.env.PATHAO_PASSWORD ||
      "",
    accessToken: decrypted?.accessToken || "",
    refreshToken: decrypted?.refreshToken || "",
    tokenExpiry: decrypted?.tokenExpiry || "",
  };

  return {
    provider: "pathao",
    apiUrl:
      doc?.apiUrl ||
      (sandbox ? COURIER_DEFAULT_URLS.pathaoSandbox : COURIER_DEFAULT_URLS.pathaoLive),
    sandbox,
    storeId: doc?.storeId || legacy?.pathao?.storeId || process.env.PATHAO_STORE_ID || "",
    isActive:
      doc?.isActive ?? legacy?.pathao?.enabled ?? Boolean(creds.clientId && creds.clientSecret),
    connectionStatus: doc?.connectionStatus || "untested",
    connectionMessage: doc?.connectionMessage || "",
    autoBooking: doc?.autoBooking ?? false,
    autoStatusSync: doc?.autoStatusSync ?? true,
    lastConnectionTest: doc?.lastConnectionTest || null,
    lastSyncAt: doc?.lastSyncAt || null,
    credentials: creds,
  };
}

export async function saveProviderConfig(
  provider: CourierProviderName,
  input: {
    apiUrl?: string;
    sandbox?: boolean;
    storeId?: string;
    isActive?: boolean;
    autoBooking?: boolean;
    autoStatusSync?: boolean;
    credentials?: Partial<SteadfastCredentials & PathaoCredentials>;
  }
) {
  await connectToDatabase();
  const current =
    provider === "steadfast"
      ? await getProviderConfig("steadfast")
      : await getProviderConfig("pathao");

  const mergedCreds = { ...current.credentials } as Record<string, unknown>;
  if (input.credentials) {
    for (const [k, v] of Object.entries(input.credentials)) {
      // Preserve existing credentials when blank/omitted
      if (typeof v === "string" && v.trim() !== "") {
        mergedCreds[k] = v.trim();
      }
    }
  }

  const nextSandbox =
    provider === "pathao"
      ? input.sandbox ?? current.sandbox
      : false;

  const nextApiUrl =
    input.apiUrl?.trim() ||
    (provider === "pathao"
      ? nextSandbox
        ? COURIER_DEFAULT_URLS.pathaoSandbox
        : COURIER_DEFAULT_URLS.pathaoLive
      : current.apiUrl || COURIER_DEFAULT_URLS.steadfast);

  const updated = await CourierConfig.findOneAndUpdate(
    { provider },
    {
      $set: {
        provider,
        apiUrl: nextApiUrl,
        sandbox: nextSandbox,
        storeId: input.storeId !== undefined ? input.storeId.trim() : current.storeId,
        isActive: input.isActive !== undefined ? Boolean(input.isActive) : current.isActive,
        autoBooking:
          input.autoBooking !== undefined ? Boolean(input.autoBooking) : current.autoBooking,
        autoStatusSync:
          input.autoStatusSync !== undefined
            ? Boolean(input.autoStatusSync)
            : current.autoStatusSync,
        encryptedCredentials: encryptJson(mergedCreds),
      },
    },
    { upsert: true, new: true }
  ).lean();

  return updated as ICourierConfigDoc;
}

export async function updatePathaoTokens(tokens: {
  accessToken: string;
  refreshToken: string;
  tokenExpiry: string;
}) {
  await connectToDatabase();
  const current = await getProviderConfig("pathao");
  const merged = {
    ...current.credentials,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    tokenExpiry: tokens.tokenExpiry,
  };
  await CourierConfig.findOneAndUpdate(
    { provider: "pathao" },
    {
      $set: {
        provider: "pathao",
        apiUrl: current.apiUrl,
        sandbox: current.sandbox,
        storeId: current.storeId,
        isActive: current.isActive,
        encryptedCredentials: encryptJson(merged),
      },
    },
    { upsert: true }
  );
}

export async function updateProviderConnectionStatus(
  provider: CourierProviderName,
  status: "connected" | "disconnected" | "error" | "untested",
  message = ""
) {
  await connectToDatabase();
  const current =
    provider === "steadfast"
      ? await getProviderConfig("steadfast")
      : await getProviderConfig("pathao");
  await CourierConfig.findOneAndUpdate(
    { provider },
    {
      $set: {
        provider,
        apiUrl: current.apiUrl,
        sandbox: current.sandbox,
        storeId: current.storeId,
        isActive: current.isActive,
        encryptedCredentials: encryptJson(current.credentials as unknown as Record<string, unknown>),
        connectionStatus: status,
        connectionMessage: message,
        lastConnectionTest: new Date(),
      },
    },
    { upsert: true }
  );
}

export async function getMaskedCourierConfigs() {
  const [sf, pt] = await Promise.all([
    getProviderConfig("steadfast"),
    getProviderConfig("pathao"),
  ]);

  return {
    steadfast: {
      provider: "steadfast" as const,
      enabled: sf.isActive,
      isActive: sf.isActive,
      baseUrl: sf.apiUrl,
      apiUrl: sf.apiUrl,
      apiKeyMasked: maskSecret(sf.credentials.apiKey),
      secretKeyMasked: maskSecret(sf.credentials.secretKey),
      hasApiKey: Boolean(sf.credentials.apiKey),
      hasSecret: Boolean(sf.credentials.secretKey),
      connectionStatus: sf.connectionStatus,
      connectionMessage: sf.connectionMessage,
      autoBooking: sf.autoBooking,
      autoStatusSync: sf.autoStatusSync,
      lastConnectionTest: sf.lastConnectionTest,
      lastSyncAt: sf.lastSyncAt,
    },
    pathao: {
      provider: "pathao" as const,
      enabled: pt.isActive,
      isActive: pt.isActive,
      sandbox: pt.sandbox,
      baseUrl: pt.apiUrl,
      apiUrl: pt.apiUrl,
      clientIdMasked: maskSecret(pt.credentials.clientId),
      clientSecretMasked: maskSecret(pt.credentials.clientSecret),
      username: pt.credentials.username,
      hasClientId: Boolean(pt.credentials.clientId),
      hasSecret: Boolean(pt.credentials.clientSecret),
      hasPassword: Boolean(pt.credentials.password),
      hasAccessToken: Boolean(pt.credentials.accessToken),
      tokenExpiry: pt.credentials.tokenExpiry || null,
      storeId: pt.storeId,
      connectionStatus: pt.connectionStatus,
      connectionMessage: pt.connectionMessage,
      autoBooking: pt.autoBooking,
      autoStatusSync: pt.autoStatusSync,
      lastConnectionTest: pt.lastConnectionTest,
      lastSyncAt: pt.lastSyncAt,
    },
  };
}
