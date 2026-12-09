import mongoose, { Schema, Model } from "mongoose";
import { IProduct } from "@/types";

const BulkTierSchema = new Schema(
  {
    minQty: { type: Number, required: true },
    maxQty: { type: Number, default: 999999 },
    pricePerUnit: { type: Number, required: true },
  },
  { _id: false }
);

const BulkTierDiscountSchema = new Schema(
  {
    minQty: { type: Number, required: true },
    discountPercent: { type: Number, required: true },
  },
  { _id: false }
);

const VariantStockSchema = new Schema(
  {
    size: { type: String, required: true },
    color: { type: String, required: true },
    stock: { type: Number, required: true, default: 0 },
  },
  { _id: false }
);

const ProductColorSchema = new Schema(
  {
    name: { type: String, required: true },
    hex: { type: String, required: true, default: "#000000" },
    images: [{ type: String }],
    order: { type: Number, default: 0 },
    priceOverride: { type: Number, default: null },
  },
  { _id: true }
);

const ProductSizeSchema = new Schema(
  {
    name: { type: String, required: true },
    order: { type: Number, default: 0 },
    priceOverride: { type: Number, default: null },
  },
  { _id: true }
);

const ProductVariantSchema = new Schema(
  {
    sku: { type: String, required: true, index: true },
    colorId: { type: String, required: true },
    size: { type: String, required: true },
    priceOverride: { type: Number, default: null },
    stock: { type: Number, required: true, default: 0, min: 0 },
  },
  { _id: true }
);

const ProductMediaSchema = new Schema(
  {
    type: { type: String, enum: ["image", "video"], default: "image" },
    url: { type: String, required: true },
    provider: { type: String, enum: ["upload", "youtube", "vimeo"], default: "upload" },
    poster: { type: String, default: "" },
    colorId: { type: String, default: "" },
    order: { type: Number, default: 0 },
    isCover: { type: Boolean, default: false },
  },
  { _id: true }
);

const ProductSchema = new Schema<IProduct>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, required: true },
    category: {
      type: String,
      required: true,
      enum: ["men", "women", "kids"],
      index: true,
    },
    subCategory: { type: String, required: true, index: true },
    brand: { type: String, default: "AURA" },
    price: { type: Number, required: true, min: 0 },
    discountPrice: { type: Number, default: 0, min: 0 },
    basePrice: { type: Number, min: 0 },
    salePrice: { type: Number, default: null },
    purchasePrice: { type: Number, default: 0, min: 0 },
    images: [{ type: String, required: true }],
    media: [ProductMediaSchema],
    sizes: { type: [Schema.Types.Mixed], default: [] },
    colors: { type: [Schema.Types.Mixed], default: [] },
    variants: [ProductVariantSchema],
    variantsStock: [VariantStockSchema],
    colorPriceOverrides: [{ colorId: String, priceOverride: Number }],
    sizePriceOverrides: [{ size: String, priceOverride: Number }],
    tags: [{ type: String, index: true }],
    isFeatured: { type: Boolean, default: false, index: true },
    isNewArrival: { type: Boolean, default: true, index: true },
    isActive: { type: Boolean, default: true, index: true },
    styleId: { type: String, default: "" },
    brandLogo: { type: String, default: "" },
    fabricSpecs: { type: String, default: "" },
    fitGuide: { type: String, default: "" },
    sizeGuide: { type: String, default: "standard-tops" },
    customSizeGuide: {
      headers: [{ type: String }],
      rows: [[{ type: String }]],
    },
    bulletPoints: [{ type: String }],
    frequentlyBoughtTogether: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    fbtDiscountPercent: { type: Number, default: 0, min: 0, max: 50 },
    ratingAvg: { type: Number, default: 5.0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    bulkPricing: [BulkTierSchema],
    bulkTiers: [BulkTierDiscountSchema],
    moq: { type: Number, default: 1, min: 1 },
    isBulkAvailable: { type: Boolean, default: false, index: true },
    sizeSetPacks: { type: String, default: "" }, // e.g. "6 pcs: S-M-L-XL pre-pack"
  },
  {
    timestamps: true,
  }
);

// Compound text index for search
ProductSchema.index({
  title: "text",
  description: "text",
  brand: "text",
  subCategory: "text",
  tags: "text",
});

// High-speed compound indexes for large-scale catalog queries & filtering
ProductSchema.index({ category: 1, subCategory: 1, price: 1, createdAt: -1 });
ProductSchema.index({ category: 1, isBulkAvailable: 1, createdAt: -1 });
ProductSchema.index({ isFeatured: 1, createdAt: -1 });
ProductSchema.index({ isNewArrival: 1, createdAt: -1 });
ProductSchema.index({ "variants.sku": 1 });

if (process.env.NODE_ENV !== "production" && mongoose.models.Product) {
  delete mongoose.models.Product;
}

const Product: Model<IProduct> =
  mongoose.models.Product || mongoose.model<IProduct>("Product", ProductSchema);

export default Product;

