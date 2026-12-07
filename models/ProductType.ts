import mongoose, { Schema, Model } from "mongoose";
import { CATEGORIES } from "@/lib/constants";

export interface IProductType {
  _id: string;
  name: string;
  slug: string;
  category: string;
  description?: string;
  isActive: boolean;
  order: number;
}

const ProductTypeSchema = new Schema<IProductType>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true, index: true },
    category: { type: String, default: "all", trim: true, lowercase: true },
    description: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

if (process.env.NODE_ENV !== "production" && mongoose.models.ProductType) {
  delete mongoose.models.ProductType;
}

const ProductType: Model<IProductType> =
  mongoose.models.ProductType ||
  mongoose.model<IProductType>("ProductType", ProductTypeSchema);

const BASE_DEFAULT_TYPES = [
  "Softgoods",
  "Shirts",
  "T-Shirts",
  "Polos",
  "Pants",
  "Jeans",
  "Hoodies & Sweatshirts",
  "Jackets",
  "Dresses",
  "Accessories",
];

export async function ensureDefaultProductTypes() {
  const count = await ProductType.countDocuments();
  if (count === 0) {
    const allNames = Array.from(
      new Set([
        ...BASE_DEFAULT_TYPES,
        ...CATEGORIES.flatMap((c) => [...c.subCategories]),
      ])
    );
    await ProductType.insertMany(
      allNames.map((name, idx) => ({
        name,
        slug: name
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, ""),
        category: "all",
        description: "",
        isActive: true,
        order: idx + 1,
      }))
    );
  }
}

export default ProductType;
