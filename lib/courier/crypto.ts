import crypto from "crypto";

function getKey(): Buffer {
  const secret =
    process.env.COURIER_ENCRYPTION_KEY ||
    process.env.DB_BACKUP_ENCRYPTION_KEY ||
    process.env.NEXTAUTH_SECRET ||
    "aura-courier-fallback-dev-key-32ch";
  return crypto.createHash("sha256").update(secret).digest();
}

export function encryptJson(payload: Record<string, unknown>): string {
  const key = getKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const json = JSON.stringify(payload);
  const encrypted = Buffer.concat([cipher.update(json, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return JSON.stringify({
    v: 1,
    alg: "aes-256-gcm",
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64"),
  });
}

export function decryptJson<T = Record<string, unknown>>(encryptedStr?: string | null): T | null {
  if (!encryptedStr) return null;
  try {
    const parsed = JSON.parse(encryptedStr);
    if (!parsed || parsed.v !== 1 || !parsed.iv || !parsed.tag || !parsed.data) {
      return null;
    }
    const key = getKey();
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(parsed.iv, "base64")
    );
    decipher.setAuthTag(Buffer.from(parsed.tag, "base64"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(parsed.data, "base64")),
      decipher.final(),
    ]);
    return JSON.parse(decrypted.toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function maskSecret(val?: string | null): string {
  if (!val) return "";
  const s = String(val);
  if (s.length <= 6) return "••••••";
  return `${s.slice(0, 3)}••••••${s.slice(-3)}`;
}

export function maskPhone(phone?: string | null): string {
  if (!phone) return "";
  const s = String(phone).trim();
  if (s.length <= 5) return "•••••";
  return `${s.slice(0, 3)}••••${s.slice(-3)}`;
}

const SENSITIVE_KEYS = new Set([
  "api_key",
  "apikey",
  "secret_key",
  "secretkey",
  "client_id",
  "clientid",
  "client_secret",
  "clientsecret",
  "password",
  "access_token",
  "accesstoken",
  "refresh_token",
  "refreshtoken",
  "authorization",
  "token",
]);

export function sanitizeLogPayload(input: unknown): unknown {
  if (input === null || input === undefined) return input;
  if (typeof input === "string") {
    return input.length > 1500 ? `${input.slice(0, 1500)}...[truncated]` : input;
  }
  if (Array.isArray(input)) {
    return input.slice(0, 20).map((item) => sanitizeLogPayload(item));
  }
  if (typeof input === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      const lower = k.toLowerCase();
      if (SENSITIVE_KEYS.has(lower)) {
        out[k] = "[REDACTED]";
      } else if (lower.includes("phone")) {
        out[k] = maskPhone(String(v ?? ""));
      } else {
        out[k] = sanitizeLogPayload(v);
      }
    }
    return out;
  }
  return input;
}
