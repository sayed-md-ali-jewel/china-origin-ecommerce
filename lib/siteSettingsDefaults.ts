import { BRAND } from "./constants";
import { DEFAULT_STOREFRONT_THEME, IStorefrontTheme } from "./themePresets";

export interface INavChildItem {
  id: string;
  label: string;
  href: string;
  enabled: boolean;
  badge?: string;
  openInNewTab?: boolean;
}

export type NavBadgeColor = "amber" | "indigo" | "emerald" | "rose" | "slate";

export interface IMegaMenuConfig {
  col1Title?: string;
  col2Title?: string;
  col1Links?: INavChildItem[];
  col2Links?: INavChildItem[];
  showBulkLink?: boolean;
  bulkLinkLabel?: string;
  bulkLinkHref?: string;
  showPromoCard?: boolean;
  promoEyebrow?: string;
  promoTitle?: string;
  promoLinkText?: string;
  promoHref?: string;
  promoImage?: string;
  showB2BCard?: boolean;
  b2bEyebrow?: string;
  b2bTitle?: string;
  b2bDescription?: string;
  b2bLinkText?: string;
  b2bHref?: string;
}

export interface INavItem {
  id: string;
  label: string;
  href: string;
  enabled: boolean;
  order: number;
  badge?: string;
  badgeColor?: NavBadgeColor;
  highlight?: boolean;
  openInNewTab?: boolean;
  megaMenuKey?: string;
  megaMenuConfig?: IMegaMenuConfig;
  children: INavChildItem[];
}

export interface IFooterLink {
  id: string;
  label: string;
  href: string;
  enabled: boolean;
}

export interface IFooterColumn {
  id: string;
  title: string;
  enabled: boolean;
  order: number;
  links: IFooterLink[];
}

export interface IFooterPillar {
  id: string;
  icon: "award" | "truck" | "shield" | "refresh";
  title: string;
  description: string;
  enabled: boolean;
}

export interface IPaymentMethodLabel {
  id: string;
  label: string;
  enabled: boolean;
}

export interface IHomePillar {
  id: string;
  icon: "banknote" | "refresh" | "truck" | "shield" | "award" | "sparkles";
  title: string;
  description: string;
  badge?: string;
  enabled: boolean;
}

export interface ISiteSettingsData {
  homePillars?: IHomePillar[];
  header: {
    brandName: string;
    brandTagline: string;
    logoUrl: string;
    mobileLogoUrl: string;
    faviconUrl?: string;
    logoHeight: number;
    showAnnouncementBar: boolean;
    announcementText: string;
    announcementPhone: string;
    announcementTrackLabel: string;
    announcementTrackHref: string;
    announcementWholesaleLabel: string;
    announcementWholesaleHref: string;
    showSearch: boolean;
    showWishlist: boolean;
    showAccount: boolean;
    showCart: boolean;
    navItems: INavItem[];
  };
  footer: {
    showFooter: boolean;
    showPillars: boolean;
    pillars: IFooterPillar[];
    brandName: string;
    logoUrl: string;
    description: string;
    columns: IFooterColumn[];
    wholesaleEmail: string;
    supportEmail: string;
    supportPhone: string;
    address: string;
    newsletter: {
      enabled: boolean;
      heading: string;
      description: string;
      placeholder: string;
      buttonText: string;
    };
    socials: {
      facebook: string;
      instagram: string;
      linkedin: string;
    };
    paymentMethods: IPaymentMethodLabel[];
    copyrightText: string;
  };
  theme?: IStorefrontTheme;
  productPage?: {
    showDeliveryExchange: boolean;
    deliveryExchangeNote?: string;
  };
  shipping?: {
    insideDhakaFee: number;
    outsideDhakaFee: number;
    expressFee: number;
    freeShippingThreshold: number;
  };
}

export const DEFAULT_SITE_SETTINGS: ISiteSettingsData = {
  theme: DEFAULT_STOREFRONT_THEME,
  productPage: {
    showDeliveryExchange: true,
    deliveryExchangeNote: "",
  },
  shipping: {
    insideDhakaFee: 60,
    outsideDhakaFee: 120,
    expressFee: 150,
    freeShippingThreshold: 2500,
  },
  homePillars: [
    {
      id: "hp-1",
      icon: "banknote",
      title: "Cash on Delivery",
      description: "Pay at your doorstep nationwide",
      badge: "64 Districts",
      enabled: true,
    },
    {
      id: "hp-2",
      icon: "refresh",
      title: "7-Day Easy Returns",
      description: "Quick size exchange & returns",
      enabled: true,
    },
    {
      id: "hp-3",
      icon: "truck",
      title: "Express Delivery",
      description: "Dhaka 24–48h · Nationwide 2–3d",
      badge: "Free ৳2,500+",
      enabled: true,
    },
    {
      id: "hp-4",
      icon: "shield",
      title: "Origin-Verified Quality",
      description: "China-mill inspected fabrics",
      enabled: true,
    },
  ],
  header: {
    brandName: BRAND.name,
    brandTagline: "Origin-Direct & B2B Supply",
    logoUrl: "",
    mobileLogoUrl: "",
    faviconUrl: "",
    logoHeight: 36,
    showAnnouncementBar: true,
    announcementText: "Complimentary nationwide delivery on retail orders over ৳2,500",
    announcementPhone: BRAND.phone,
    announcementTrackLabel: "Track Order",
    announcementTrackHref: "/order-tracking",
    announcementWholesaleLabel: "Wholesale / B2B",
    announcementWholesaleHref: "/wholesale",
    showSearch: true,
    showWishlist: true,
    showAccount: true,
    showCart: true,
    navItems: [
      {
        id: "nav-men",
        label: "Men",
        href: "/men",
        enabled: true,
        order: 1,
        megaMenuKey: "men",
        children: [],
      },
      {
        id: "nav-women",
        label: "Women",
        href: "/women",
        enabled: true,
        order: 2,
        megaMenuKey: "women",
        children: [],
      },
      {
        id: "nav-kids",
        label: "Kids",
        href: "/kids",
        enabled: true,
        order: 3,
        megaMenuKey: "kids",
        children: [],
      },
      {
        id: "nav-teen",
        label: "Teen",
        href: "/shop?category=teen",
        enabled: true,
        order: 4,
        megaMenuKey: "",
        children: [],
      },
      {
        id: "nav-sports",
        label: "Sports",
        href: "/shop?category=sports",
        enabled: true,
        order: 5,
        megaMenuKey: "",
        children: [],
      },
      {
        id: "nav-all",
        label: "All Apparel",
        href: "/shop",
        enabled: true,
        order: 6,
        megaMenuKey: "",
        children: [],
      },
      {
        id: "nav-bulk",
        label: "Bulk Orders",
        href: "/bulk-order",
        enabled: true,
        order: 7,
        badge: "B2B",
        highlight: true,
        megaMenuKey: "",
        children: [],
      },
    ],
  },
  footer: {
    showFooter: true,
    showPillars: true,
    pillars: [
      {
        id: "pil-1",
        icon: "award",
        title: "Artisanal Quality",
        description: "Finest long-staple cottons, raw denims, and sustainably sourced fabrics.",
        enabled: true,
      },
      {
        id: "pil-2",
        icon: "truck",
        title: "Global Express Delivery",
        description: "Complimentary retail delivery over ৳2,500 & freight forwarding for bulk orders.",
        enabled: true,
      },
      {
        id: "pil-3",
        icon: "shield",
        title: "Verified B2B Supply",
        description: "Direct manufacturing capacity with transparent volume pricing tiers and low MOQ.",
        enabled: true,
      },
      {
        id: "pil-4",
        icon: "refresh",
        title: "Seamless Exchanges",
        description: "7-day effortless retail returns & satisfaction guarantees on wholesale samples.",
        enabled: true,
      },
    ],
    brandName: BRAND.name,
    logoUrl: "",
    description: `${BRAND.description} Engineering bespoke fashion silhouettes alongside China-origin garment manufacturing for high-growth retailers.`,
    columns: [
      {
        id: "col-collections",
        title: "Collections",
        enabled: true,
        order: 1,
        links: [
          { id: "l-men", label: "Men's Collection", href: "/men", enabled: true },
          { id: "l-women", label: "Women's Collection", href: "/women", enabled: true },
          { id: "l-kids", label: "Kids' Collection", href: "/kids", enabled: true },
          { id: "l-new", label: "New Arrivals", href: "/shop?isNewArrival=true", enabled: true },
          { id: "l-feat", label: "Featured Capsule", href: "/shop?isFeatured=true", enabled: true },
        ],
      },
      {
        id: "col-wholesale",
        title: "Wholesale & B2B",
        enabled: true,
        order: 2,
        links: [
          { id: "l-matrix", label: "Bulk Order Matrix Sheet", href: "/bulk-order", enabled: true },
          { id: "l-reg", label: "Register B2B Account", href: "/wholesale/register", enabled: true },
          { id: "l-quotes", label: "My Quotations (RFQ)", href: "/account/quotes", enabled: true },
          { id: "l-terms", label: "Wholesale Terms of Sale", href: "/terms", enabled: true },
        ],
      },
      {
        id: "col-care",
        title: "Client Services",
        enabled: true,
        order: 3,
        links: [
          { id: "l-about", label: "About Us", href: "/about", enabled: true },
          { id: "l-contact", label: "Contact Concierge", href: "/contact", enabled: true },
          { id: "l-faq", label: "FAQ & Shipping", href: "/faq", enabled: true },
          { id: "l-priv", label: "Privacy Policy", href: "/privacy", enabled: true },
          { id: "l-ret", label: "Returns & Refunds", href: "/terms", enabled: true },
        ],
      },
    ],
    wholesaleEmail: BRAND.wholesaleEmail,
    supportEmail: BRAND.email,
    supportPhone: BRAND.phone,
    address: BRAND.address,
    newsletter: {
      enabled: true,
      heading: "Join Our Newsletter",
      description: "Receive seasonal releases, private offers, and B2B catalog updates.",
      placeholder: "Enter your corporate or personal email",
      buttonText: "Subscribe",
    },
    socials: {
      facebook: BRAND.socials.facebook,
      instagram: BRAND.socials.instagram,
      linkedin: BRAND.socials.linkedin,
    },
    paymentMethods: [
      { id: "pm-cod", label: "Cash on Delivery", enabled: true },
      { id: "pm-bkash", label: "bKash & Nagad", enabled: true },
      { id: "pm-stripe", label: "Stripe Verified", enabled: true },
      { id: "pm-wire", label: "B2B Bank Wire", enabled: true },
    ],
    copyrightText: "© {year} {brand}. All rights reserved.",
  },
};
