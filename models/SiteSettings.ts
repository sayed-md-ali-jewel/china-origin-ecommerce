import mongoose, { Schema, Model } from "mongoose";
import { ISiteSettingsData } from "@/lib/siteSettingsDefaults";
import { IShippingConfig } from "@/lib/shipping";
import { IManualPaymentAccounts } from "@/lib/paymentAccounts";

export interface ISiteSettingsDoc extends ISiteSettingsData {
  key: string;
  shipping?: IShippingConfig;
  paymentAccounts?: IManualPaymentAccounts;
  updatedAt?: Date;
  createdAt?: Date;
}

const NavChildSchema = new Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    href: { type: String, required: true },
    enabled: { type: Boolean, default: true },
    badge: { type: String, default: "" },
    openInNewTab: { type: Boolean, default: false },
  },
  { _id: false }
);

const MegaMenuConfigSchema = new Schema(
  {
    col1Title: { type: String, default: "" },
    col2Title: { type: String, default: "" },
    col1Links: { type: [NavChildSchema], default: [] },
    col2Links: { type: [NavChildSchema], default: [] },
    showBulkLink: { type: Boolean, default: true },
    bulkLinkLabel: { type: String, default: "" },
    bulkLinkHref: { type: String, default: "" },
    showPromoCard: { type: Boolean, default: true },
    promoEyebrow: { type: String, default: "" },
    promoTitle: { type: String, default: "" },
    promoLinkText: { type: String, default: "" },
    promoHref: { type: String, default: "" },
    promoImage: { type: String, default: "" },
    showB2BCard: { type: Boolean, default: true },
    b2bEyebrow: { type: String, default: "" },
    b2bTitle: { type: String, default: "" },
    b2bDescription: { type: String, default: "" },
    b2bLinkText: { type: String, default: "" },
    b2bHref: { type: String, default: "" },
  },
  { _id: false }
);

const NavItemSchema = new Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    href: { type: String, required: true },
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    badge: { type: String, default: "" },
    badgeColor: {
      type: String,
      enum: ["amber", "indigo", "emerald", "rose", "slate"],
      default: "amber",
    },
    highlight: { type: Boolean, default: false },
    openInNewTab: { type: Boolean, default: false },
    megaMenuKey: { type: String, default: "" },
    megaMenuConfig: { type: MegaMenuConfigSchema, default: undefined },
    children: { type: [NavChildSchema], default: [] },
  },
  { _id: false }
);

const FooterLinkSchema = new Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    href: { type: String, required: true },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const FooterColumnSchema = new Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    links: { type: [FooterLinkSchema], default: [] },
  },
  { _id: false }
);

const FooterPillarSchema = new Schema(
  {
    id: { type: String, required: true },
    icon: { type: String, enum: ["award", "truck", "shield", "refresh"], default: "award" },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const PaymentMethodLabelSchema = new Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const HomePillarSchema = new Schema(
  {
    id: { type: String, required: true },
    icon: {
      type: String,
      enum: ["banknote", "refresh", "truck", "shield", "award", "sparkles"],
      default: "shield",
    },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    badge: { type: String, default: "" },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const SiteSettingsSchema = new Schema<ISiteSettingsDoc>(
  {
    key: { type: String, required: true, unique: true, default: "global" },
    homePillars: { type: [HomePillarSchema], default: [] },
    header: {
      brandName: { type: String, default: "" },
      brandTagline: { type: String, default: "" },
      logoUrl: { type: String, default: "" },
      mobileLogoUrl: { type: String, default: "" },
      faviconUrl: { type: String, default: "" },
      logoHeight: { type: Number, default: 36 },
      showAnnouncementBar: { type: Boolean, default: true },
      announcementText: { type: String, default: "" },
      announcementPhone: { type: String, default: "" },
      announcementTrackLabel: { type: String, default: "Track Order" },
      announcementTrackHref: { type: String, default: "/order-tracking" },
      announcementWholesaleLabel: { type: String, default: "Wholesale / B2B" },
      announcementWholesaleHref: { type: String, default: "/wholesale" },
      showSearch: { type: Boolean, default: true },
      showWishlist: { type: Boolean, default: true },
      showAccount: { type: Boolean, default: true },
      showCart: { type: Boolean, default: true },
      navItems: { type: [NavItemSchema], default: [] },
    },
    footer: {
      showFooter: { type: Boolean, default: true },
      showPillars: { type: Boolean, default: true },
      pillars: { type: [FooterPillarSchema], default: [] },
      brandName: { type: String, default: "" },
      logoUrl: { type: String, default: "" },
      description: { type: String, default: "" },
      columns: { type: [FooterColumnSchema], default: [] },
      wholesaleEmail: { type: String, default: "" },
      supportEmail: { type: String, default: "" },
      supportPhone: { type: String, default: "" },
      address: { type: String, default: "" },
      newsletter: {
        enabled: { type: Boolean, default: true },
        heading: { type: String, default: "" },
        description: { type: String, default: "" },
        placeholder: { type: String, default: "" },
        buttonText: { type: String, default: "Subscribe" },
      },
      socials: {
        facebook: { type: String, default: "" },
        instagram: { type: String, default: "" },
        linkedin: { type: String, default: "" },
      },
      paymentMethods: { type: [PaymentMethodLabelSchema], default: [] },
      copyrightText: { type: String, default: "© {year} {brand}. All rights reserved." },
    },
    shipping: {
      insideDhakaFee: { type: Number, default: 60 },
      outsideDhakaFee: { type: Number, default: 120 },
      expressFee: { type: Number, default: 150 },
      freeShippingThreshold: { type: Number, default: 2500 },
      districtOverrides: {
        type: [
          new Schema(
            {
              district: { type: String, required: true },
              fee: { type: Number, required: true, min: 0 },
            },
            { _id: false }
          ),
        ],
        default: [],
      },
    },
    paymentAccounts: {
      bkashNumber: { type: String, default: "01700-000000" },
      bkashAccountType: { type: String, default: "Merchant" },
      nagadNumber: { type: String, default: "01700-000000" },
      nagadAccountType: { type: String, default: "Merchant" },
      bankName: { type: String, default: "Eastern Bank PLC" },
      bankAccountName: { type: String, default: "China Origin Ltd." },
      bankAccountNumber: { type: String, default: "112-0049-8832-01" },
      bankBranch: { type: String, default: "Gulshan Branch" },
      bankRoutingNumber: { type: String, default: "" },
    },
    theme: {
      presetId: { type: String, default: "obsidian-amber" },
      pageBg: { type: String, default: "#FFFFFF" },
      surfaceBg: { type: String, default: "#FFFFFF" },
      headerBg: { type: String, default: "#FFFFFF" },
      footerBg: { type: String, default: "#09090B" },
      titleColor: { type: String, default: "#09090B" },
      subtitleColor: { type: String, default: "#64748B" },
      accentColor: { type: String, default: "#B45309" },
      menuHoverColor: { type: String, default: "#B45309" },
      buttonBg: { type: String, default: "#18181B" },
      buttonHoverBg: { type: String, default: "#27272A" },
      buttonText: { type: String, default: "#FFFFFF" },
      tabActiveBg: { type: String, default: "#18181B" },
      tabActiveText: { type: String, default: "#FFFFFF" },
      borderColor: { type: String, default: "#E4E4E7" },
    },
    productPage: {
      showDeliveryExchange: { type: Boolean, default: true },
      deliveryExchangeNote: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

if (process.env.NODE_ENV !== "production" && mongoose.models.SiteSettings) {
  delete mongoose.models.SiteSettings;
}

const SiteSettings: Model<ISiteSettingsDoc> =
  mongoose.models.SiteSettings ||
  mongoose.model<ISiteSettingsDoc>("SiteSettings", SiteSettingsSchema);

export default SiteSettings;
