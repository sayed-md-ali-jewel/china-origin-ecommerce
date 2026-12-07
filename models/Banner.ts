import mongoose, { Schema, Model } from "mongoose";
import { IBanner } from "@/types";

const BannerSchema = new Schema<IBanner>(
  {
    image: { type: String, default: "" },
    title: { type: String, required: true },
    subtitle: { type: String, default: "" },
    badgeText: { type: String, default: "" },
    promoCode: { type: String, default: "" },
    ctaLabel: { type: String, default: "" },
    secondaryCtaLabel: { type: String, default: "" },
    secondaryCtaLink: { type: String, default: "" },
    features: {
      type: [{ title: { type: String, default: "" }, text: { type: String, default: "" } }],
      default: [],
    },
    rfqTitle: { type: String, default: "" },
    rfqDescription: { type: String, default: "" },
    rfqStats: {
      type: [{ label: { type: String, default: "" }, value: { type: String, default: "" } }],
      default: [],
    },
    rfqCtaLabel: { type: String, default: "" },
    rfqCtaLink: { type: String, default: "" },
    link: { type: String, required: true },
    position: {
      type: String,
      enum: ["hero", "mid", "sidebar"],
      default: "hero",
    },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

if (process.env.NODE_ENV !== "production" && mongoose.models.Banner) {
  delete mongoose.models.Banner;
}

const Banner: Model<IBanner> =
  mongoose.models.Banner || mongoose.model<IBanner>("Banner", BannerSchema);

export default Banner;

