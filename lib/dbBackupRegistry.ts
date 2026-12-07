import mongoose, { Model, Types } from "mongoose";
import AuditLog from "@/models/AuditLog";
import Banner from "@/models/Banner";
import BulkQuote from "@/models/BulkQuote";
import BulkRequest from "@/models/BulkRequest";
import Coupon from "@/models/Coupon";
import CourierConfig from "@/models/CourierConfig";
import Department from "@/models/Department";
import Order from "@/models/Order";
import PaymentGatewayConfig from "@/models/PaymentGatewayConfig";
import PaymentTransaction from "@/models/PaymentTransaction";
import Product from "@/models/Product";
import Review from "@/models/Review";
import SiteSettings from "@/models/SiteSettings";
import SizeGuide from "@/models/SizeGuide";
import StockMovement from "@/models/StockMovement";
import User from "@/models/User";
import WholesaleLedger from "@/models/WholesaleLedger";
import OverviewTemplate from "@/models/OverviewTemplate";

export const SCHEMA_VERSION = "2026.12.1";
export const APP_VERSION = "1.0.0";

export interface ModelDescriptor {
  modelName: string;
  collectionName: string;
  label: string;
  model: Model<any>;
  references: { path: string; targetModel: string; targetCollection: string }[];
  uniqueFields: string[];
  schemaFields: Record<string, { type: string; required: boolean; ref?: string }>;
}

const MODEL_LABELS: Record<string, string> = {
  Product: "Products",
  User: "Customers & Staff",
  Order: "Orders & Order Items",
  PaymentTransaction: "Payment Transactions",
  PaymentGatewayConfig: "Payment Gateway Settings",
  CourierConfig: "Courier Settings",
  StockMovement: "Stock Transactions",
  WholesaleLedger: "Wholesale Ledger",
  BulkRequest: "Bulk Requests (RFQ)",
  BulkQuote: "Custom Quotations",
  Coupon: "Coupons & Discounts",
  Banner: "Banners & Promos",
  Department: "Departments & Categories",
  SiteSettings: "Site Settings",
  SizeGuide: "Size Guides",
  Review: "Product Reviews",
  AuditLog: "Audit Logs",
  OverviewTemplate: "Overview Templates",
};

const ALL_APP_MODELS: Model<any>[] = [
  Product,
  User,
  Department,
  SizeGuide,
  Banner,
  Coupon,
  SiteSettings,
  CourierConfig,
  PaymentGatewayConfig,
  BulkRequest,
  BulkQuote,
  Order,
  PaymentTransaction,
  StockMovement,
  WholesaleLedger,
  Review,
  AuditLog,
  OverviewTemplate,
];

/**
 * Ensures all application Mongoose models are registered and returns descriptors
 * with dynamically inspected schema fields, foreign-key references, and unique keys.
 */
export function getRegisteredModelDescriptors(): ModelDescriptor[] {
  const nameToCollection = new Map<string, string>();
  for (const m of ALL_APP_MODELS) {
    nameToCollection.set(m.modelName, m.collection.collectionName);
  }

  return ALL_APP_MODELS.map((m) => {
    const references: { path: string; targetModel: string; targetCollection: string }[] = [];
    const uniqueFields: string[] = [];
    const schemaFields: Record<string, { type: string; required: boolean; ref?: string }> = {};

    const inspectSchema = (schema: mongoose.Schema, prefix = "") => {
      schema.eachPath((pathname, schematype: any) => {
        if (pathname === "__v") return;
        const fullPath = prefix ? `${prefix}.${pathname}` : pathname;
        const options = schematype.options || {};
        const casterOptions = schematype.caster?.options || {};
        const ref = options.ref || casterOptions.ref;

        schemaFields[fullPath] = {
          type: schematype.instance || "Mixed",
          required: Boolean(options.required),
          ...(ref ? { ref } : {}),
        };

        if (options.unique) {
          uniqueFields.push(fullPath);
        }

        if (ref && nameToCollection.has(ref)) {
          references.push({
            path: fullPath,
            targetModel: ref,
            targetCollection: nameToCollection.get(ref)!,
          });
        }

        if (schematype.schema) {
          inspectSchema(schematype.schema, fullPath);
        }
      });
    };

    inspectSchema(m.schema);

    return {
      modelName: m.modelName,
      collectionName: m.collection.collectionName,
      label: MODEL_LABELS[m.modelName] || m.modelName,
      model: m,
      references,
      uniqueFields,
      schemaFields,
    };
  });
}

/**
 * Computes a deterministic topological order so parent collections are restored
 * before dependent child collections. Circular dependencies (e.g. Order <-> BulkQuote)
 * are broken gracefully by preferring core entities first.
 */
export function getTopologicalCollectionOrder(
  descriptors: ModelDescriptor[],
  subsetCollections?: string[]
): string[] {
  const allowed = subsetCollections ? new Set(subsetCollections) : null;
  const filtered = allowed
    ? descriptors.filter((d) => allowed.has(d.collectionName))
    : descriptors;

  const byCol = new Map(filtered.map((d) => [d.collectionName, d]));
  const visited = new Set<string>();
  const visiting = new Set<string>();
  const order: string[] = [];

  // Deterministic priority: Products & Users before Orders, Orders before Transactions/Ledger
  const priorityHint: Record<string, number> = {
    products: 1,
    departments: 2,
    sizeguides: 3,
    banners: 4,
    coupons: 5,
    sitesettings: 6,
    courierconfigs: 7,
    paymentgatewayconfigs: 8,
    users: 9,
    bulkrequests: 10,
    bulkquotes: 11,
    orders: 12,
    paymenttransactions: 13,
    stockmovements: 14,
    wholesaleledgers: 15,
    reviews: 16,
    auditlogs: 17,
  };

  const sorted = [...filtered].sort(
    (a, b) => (priorityHint[a.collectionName] ?? 99) - (priorityHint[b.collectionName] ?? 99)
  );

  function visit(col: string) {
    if (visited.has(col) || visiting.has(col)) return;
    const desc = byCol.get(col);
    if (!desc) return;
    visiting.add(col);
    for (const ref of desc.references) {
      if (ref.targetCollection !== col && byCol.has(ref.targetCollection)) {
        // Avoid infinite cycle between orders and bulkquotes; bulkquotes comes first
        if (col === "bulkquotes" && ref.targetCollection === "orders") continue;
        visit(ref.targetCollection);
      }
    }
    visiting.delete(col);
    visited.add(col);
    order.push(col);
  }

  for (const d of sorted) {
    visit(d.collectionName);
  }

  return order;
}

/**
 * Serializes MongoDB documents into JSON-safe EJSON preserving ObjectId and Date types.
 */
export function serializeDoc(value: any): any {
  if (value === null || value === undefined) return value;
  if (value instanceof Types.ObjectId || value?._bsontype === "ObjectId") {
    return { __ejsonType: "ObjectId", value: value.toString() };
  }
  if (value instanceof Date) {
    return { __ejsonType: "Date", value: value.toISOString() };
  }
  if (Buffer.isBuffer(value)) {
    return { __ejsonType: "Buffer", value: value.toString("base64") };
  }
  if (Array.isArray(value)) {
    return value.map(serializeDoc);
  }
  if (typeof value === "object") {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = serializeDoc(v);
    }
    return out;
  }
  return value;
}

/**
 * Deserializes EJSON back into native MongoDB ObjectId / Date / Buffer values.
 */
export function deserializeDoc(value: any): any {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map(deserializeDoc);
  }
  if (typeof value === "object") {
    if (value.__ejsonType === "ObjectId" && typeof value.value === "string") {
      return Types.ObjectId.isValid(value.value)
        ? new Types.ObjectId(value.value)
        : value.value;
    }
    if (value.__ejsonType === "Date" && typeof value.value === "string") {
      const d = new Date(value.value);
      return Number.isNaN(d.getTime()) ? value.value : d;
    }
    if (value.__ejsonType === "Buffer" && typeof value.value === "string") {
      return Buffer.from(value.value, "base64");
    }
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = deserializeDoc(v);
    }
    return out;
  }
  return value;
}

/**
 * Extracts raw ObjectId hex string from either a native ObjectId, EJSON ObjectId, or string.
 */
export function extractObjectIdHex(val: any): string | null {
  if (!val) return null;
  if (typeof val === "string") {
    return Types.ObjectId.isValid(val) ? val : null;
  }
  if (val instanceof Types.ObjectId || val?._bsontype === "ObjectId") {
    return val.toString();
  }
  if (typeof val === "object" && val.__ejsonType === "ObjectId" && typeof val.value === "string") {
    return Types.ObjectId.isValid(val.value) ? val.value : null;
  }
  return null;
}

export function getModelByCollection(collectionName: string): ModelDescriptor | undefined {
  return getRegisteredModelDescriptors().find((d) => d.collectionName === collectionName);
}

export function getDbInstance() {
  return mongoose.connection.db;
}
