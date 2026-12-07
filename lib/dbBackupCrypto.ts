import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

const BACKUP_DIR = path.resolve(process.cwd(), "storage", "db-backups");

export function getBackupDirectory(): string {
  return BACKUP_DIR;
}

export async function ensureBackupDirectory(): Promise<string> {
  await fs.mkdir(BACKUP_DIR, { recursive: true });
  return BACKUP_DIR;
}

/**
 * Resolves a backup filename safely inside `storage/db-backups/` to prevent path traversal.
 */
export function resolveSafeBackupPath(filename: string): string {
  const base = path.basename(filename);
  if (!base || base !== filename || base.includes("..") || base.includes("/") || base.includes("\\")) {
    throw new Error("Invalid backup filename");
  }
  const resolved = path.resolve(BACKUP_DIR, base);
  if (!resolved.startsWith(BACKUP_DIR + path.sep)) {
    throw new Error("Unsafe backup file path");
  }
  return resolved;
}

export function computeSha256(content: Buffer | string): string {
  return crypto.createHash("sha256").update(content).digest("hex");
}

function getEncryptionKey(): Buffer | null {
  const secret = process.env.DB_BACKUP_ENCRYPTION_KEY || process.env.NEXTAUTH_SECRET;
  if (!secret) return null;
  return crypto.createHash("sha256").update(secret).digest();
}

export interface EncryptedEnvelope {
  __encrypted: true;
  algorithm: "aes-256-gcm";
  iv: string;
  authTag: string;
  ciphertext: string;
}

export function encryptBackupString(plaintext: string): EncryptedEnvelope {
  const key = getEncryptionKey();
  if (!key) {
    throw new Error("Encryption key unavailable (configure DB_BACKUP_ENCRYPTION_KEY or NEXTAUTH_SECRET)");
  }
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    __encrypted: true,
    algorithm: "aes-256-gcm",
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
    ciphertext: encrypted.toString("base64"),
  };
}

export function decryptBackupEnvelope(envelope: EncryptedEnvelope): string {
  const key = getEncryptionKey();
  if (!key) {
    throw new Error("Decryption key unavailable (configure DB_BACKUP_ENCRYPTION_KEY or NEXTAUTH_SECRET)");
  }
  const iv = Buffer.from(envelope.iv, "base64");
  const authTag = Buffer.from(envelope.authTag, "base64");
  const ciphertext = Buffer.from(envelope.ciphertext, "base64");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString("utf8");
}

export function isEncryptedEnvelope(obj: any): obj is EncryptedEnvelope {
  return Boolean(
    obj &&
      typeof obj === "object" &&
      obj.__encrypted === true &&
      obj.algorithm === "aes-256-gcm" &&
      typeof obj.iv === "string" &&
      typeof obj.authTag === "string" &&
      typeof obj.ciphertext === "string"
  );
}
