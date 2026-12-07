import mongoose, { Schema, Model } from "mongoose";
import { CATEGORIES } from "@/lib/constants";

export interface IDepartment {
  _id: string;
  name: string;
  slug: string;
  href?: string;
  image: string;
  eyebrow?: string;
  subCategories: string[];
  isActive: boolean;
  order: number;
}

const DepartmentSchema = new Schema<IDepartment>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    href: { type: String, default: "" },
    image: { type: String, required: true },
    eyebrow: { type: String, default: "Collection" },
    subCategories: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const Department: Model<IDepartment> =
  mongoose.models.Department ||
  mongoose.model<IDepartment>("Department", DepartmentSchema);

export async function ensureDefaultDepartments() {
  const count = await Department.countDocuments();
  if (count === 0) {
    await Department.insertMany(
      CATEGORIES.map((c, idx) => ({
        name: c.name,
        slug: c.slug,
        href: `/${c.slug}`,
        image: c.image,
        eyebrow: "Collection",
        subCategories: [...c.subCategories],
        isActive: true,
        order: idx + 1,
      }))
    );
  }
}

export default Department;
