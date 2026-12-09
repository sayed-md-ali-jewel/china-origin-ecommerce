import { z } from "zod";

export const ProductColorSchema = z.object({
  _id: z.string().optional(),
  name: z.string().min(1, "Color name is required"),
  hex: z.string().min(1, "Hex code is required"),
  images: z.array(z.string()).default([]),
  order: z.number().default(0),
  priceOverride: z.number().nullable().optional(),
});

export const ProductSizeSchema = z.object({
  _id: z.string().optional(),
  name: z.string().min(1, "Size name is required"),
  order: z.number().default(0),
  priceOverride: z.number().nullable().optional(),
});

export const ProductVariantSchema = z.object({
  _id: z.string().optional(),
  sku: z.string().min(1, "SKU is required"),
  colorId: z.string().min(1, "Color identifier is required"),
  size: z.string().min(1, "Size is required"),
  priceOverride: z.number().nullable().optional(),
  stock: z.number().min(0, "Stock cannot be negative").default(0),
});

export const ProductMediaSchema = z.object({
  _id: z.string().optional(),
  type: z.enum(["image", "video"]).default("image"),
  url: z
    .string()
    .min(1, "Valid media URL required")
    .refine(
      (v) => v.startsWith("/") || z.string().url().safeParse(v).success,
      "Valid media URL required"
    ),
  provider: z.enum(["upload", "youtube", "vimeo"]).default("upload"),
  poster: z.string().optional(),
  colorId: z.string().optional(),
  order: z.number().default(0),
  isCover: z.boolean().default(false),
});

export const BulkTierDiscountSchema = z.object({
  minQty: z.number().min(1),
  discountPercent: z.number().min(0).max(100),
});

export const CreateProductInputSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters"),
  description: z.string().min(5, "Description must be at least 5 characters"),
  category: z.enum(["men", "women", "kids"]),
  subCategory: z.string().min(1, "Subcategory is required"),
  brand: z.string().default("AURA"),
  price: z.number().min(0),
  discountPrice: z.number().min(0).optional().default(0),
  basePrice: z.number().min(0).optional(),
  salePrice: z.number().nullable().optional(),
  purchasePrice: z.number().min(0).optional().default(0),
  images: z.array(z.string()).default([]),
  media: z.array(ProductMediaSchema).optional(),
  colors: z.array(z.union([ProductColorSchema, z.string()])).default([]),
  sizes: z.array(z.union([ProductSizeSchema, z.string()])).default([]),
  variants: z.array(ProductVariantSchema).optional(),
  tags: z.union([z.array(z.string()), z.string()]).optional(),
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(true),
  isActive: z.boolean().default(true).optional(),
  styleId: z.string().optional(),
  brandLogo: z.string().optional(),
  fabricSpecs: z.string().optional(),
  fitGuide: z.string().optional(),
  sizeGuide: z.string().optional(),
  customSizeGuide: z
    .object({
      headers: z.array(z.string()).default([]),
      rows: z.array(z.array(z.string())).default([]),
    })
    .optional(),
  bulletPoints: z.array(z.string()).optional(),
  frequentlyBoughtTogether: z.array(z.string()).optional().default([]),
  fbtDiscountPercent: z.number().min(0).max(50).optional().default(0),
  isBulkAvailable: z.boolean().default(false),
  moq: z.number().min(1).default(1),
  sizeSetPacks: z.string().optional().default(""),
  bulkPricing: z.array(z.any()).optional().default([]),
  bulkTiers: z.array(BulkTierDiscountSchema).optional().default([]),
});

export const UpdateProductInputSchema = CreateProductInputSchema.partial();

