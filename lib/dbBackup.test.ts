import { describe, expect, it, beforeAll } from "vitest";
import { Types } from "mongoose";
import {
  deserializeDoc,
  getRegisteredModelDescriptors,
  getTopologicalCollectionOrder,
  serializeDoc,
} from "./dbBackupRegistry";
import {
  computeSha256,
  decryptBackupEnvelope,
  encryptBackupString,
  isEncryptedEnvelope,
  resolveSafeBackupPath,
} from "./dbBackupCrypto";
import { parseBackupContent } from "./dbBackupEngine";

beforeAll(() => {
  process.env.DB_BACKUP_ENCRYPTION_KEY = "test-backup-encryption-secret-key";
});

describe("Database Backup Registry & Topological Ordering", () => {
  it("discovers all 17 Mongoose models with foreign-key references", () => {
    const descriptors = getRegisteredModelDescriptors();
    expect(descriptors.length).toBeGreaterThanOrEqual(17);

    const orderDesc = descriptors.find((d) => d.collectionName === "orders");
    expect(orderDesc).toBeDefined();
    expect(orderDesc!.references.some((r) => r.targetCollection === "users")).toBe(true);
    expect(orderDesc!.references.some((r) => r.targetCollection === "products")).toBe(true);
  });

  it("orders parent collections before dependent child collections", () => {
    const descriptors = getRegisteredModelDescriptors();
    const order = getTopologicalCollectionOrder(descriptors);

    expect(order.indexOf("products")).toBeLessThan(order.indexOf("orders"));
    expect(order.indexOf("users")).toBeLessThan(order.indexOf("orders"));
    expect(order.indexOf("orders")).toBeLessThan(order.indexOf("paymenttransactions"));
    expect(order.indexOf("orders")).toBeLessThan(order.indexOf("wholesaleledgers"));
  });
});

describe("EJSON Serialization & Deserialization", () => {
  it("preserves ObjectId, Date, and nested arrays across JSON round-trip", () => {
    const id = new Types.ObjectId();
    const date = new Date("2026-12-02T10:00:00.000Z");
    const doc = {
      _id: id,
      createdAt: date,
      items: [{ product: id, qty: 2 }],
    };

    const json = JSON.stringify(serializeDoc(doc));
    const restored = deserializeDoc(JSON.parse(json));

    expect(restored._id).toBeInstanceOf(Types.ObjectId);
    expect(restored._id.toString()).toBe(id.toString());
    expect(restored.createdAt).toBeInstanceOf(Date);
    expect(restored.createdAt.toISOString()).toBe(date.toISOString());
    expect(restored.items[0].product).toBeInstanceOf(Types.ObjectId);
  });
});

describe("Backup Security, Path Traversal & Encryption", () => {
  it("prevents path traversal outside backup directory", () => {
    expect(() => resolveSafeBackupPath("../secret.json")).toThrow();
    expect(() => resolveSafeBackupPath("sub/file.json")).toThrow();
    expect(() => resolveSafeBackupPath("valid-backup.json")).not.toThrow();
  });

  it("encrypts and decrypts backup payloads with AES-256-GCM and SHA-256", () => {
    const plaintext = JSON.stringify({ hello: "world" });
    const hash = computeSha256(plaintext);
    expect(hash).toHaveLength(64);

    const envelope = encryptBackupString(plaintext);
    expect(isEncryptedEnvelope(envelope)).toBe(true);
    expect(decryptBackupEnvelope(envelope)).toBe(plaintext);
  });
});

describe("Backup Parsing & Validation", () => {
  it("parses valid JSON and NDJSON backups and rejects invalid ones", () => {
    const jsonBackup = JSON.stringify({
      metadata: {
        formatVersion: "1.0",
        databaseType: "mongodb",
        appVersion: "1.0.0",
        schemaVersion: "2026.12.1",
        backupType: "full",
        exportedAt: new Date().toISOString(),
        exportedBy: "Admin",
        collections: ["products"],
        dependencyOrder: ["products"],
        recordCounts: { products: 1 },
        totalRecords: 1,
      },
      data: { products: [{ name: "Test Shirt" }] },
    });

    const parsedJson = parseBackupContent(jsonBackup);
    expect(parsedJson.format).toBe("json");
    expect(parsedJson.payload.data?.products).toHaveLength(1);

    const ndjson = [
      JSON.stringify({
        __header: true,
        metadata: {
          formatVersion: "1.0",
          databaseType: "mongodb",
          appVersion: "1.0.0",
          schemaVersion: "2026.12.1",
          backupType: "full",
          exportedAt: new Date().toISOString(),
          exportedBy: "Admin",
          collections: ["products"],
          dependencyOrder: ["products"],
          recordCounts: { products: 1 },
          totalRecords: 1,
        },
      }),
      JSON.stringify({ __collection: "products", doc: { name: "Streamed Shirt" } }),
    ].join("\n");

    const parsedNdjson = parseBackupContent(ndjson);
    expect(parsedNdjson.format).toBe("ndjson");
    expect(parsedNdjson.payload.data?.products[0].name).toBe("Streamed Shirt");

    expect(() => parseBackupContent("")).toThrow();
    expect(() => parseBackupContent('{"metadata":{"databaseType":"postgres"}}')).toThrow();
  });
});
