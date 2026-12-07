import mongoose, { Schema, Model } from "mongoose";

export interface ISizeGuide {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  headers: string[];
  rows: string[][];
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

const SizeGuideSchema = new Schema<ISizeGuide>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, default: "" },
    headers: [{ type: String, required: true }],
    rows: [[{ type: String }]],
  },
  {
    timestamps: true,
  }
);

const SizeGuide: Model<ISizeGuide> =
  mongoose.models.SizeGuide || mongoose.model<ISizeGuide>("SizeGuide", SizeGuideSchema);

export default SizeGuide;
