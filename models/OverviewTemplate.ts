import mongoose, { Schema, Model } from "mongoose";

export interface IOverviewTemplate {
  _id: string;
  title: string;
  subCategory: string;
  content: string;
  createdByName?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

const OverviewTemplateSchema = new Schema<IOverviewTemplate>(
  {
    title: { type: String, required: true, trim: true },
    subCategory: { type: String, default: "Apparel", trim: true, index: true },
    content: { type: String, required: true, trim: true },
    createdByName: { type: String, default: "Admin" },
  },
  { timestamps: true }
);

const OverviewTemplate: Model<IOverviewTemplate> =
  mongoose.models.OverviewTemplate ||
  mongoose.model<IOverviewTemplate>("OverviewTemplate", OverviewTemplateSchema);

export default OverviewTemplate;
