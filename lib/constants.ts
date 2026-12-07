export const BRAND = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || "CHINA ORIGIN",
  tagline: "Modern Elegance & High-Volume B2B Manufacturing",
  description: "Luxury everyday essentials and bespoke bulk apparel manufacturing for Men, Women, and Kids.",
  currency: "৳",
  phone: "+1 (800) 555-AURA",
  email: "concierge@auraapparel.com",
  wholesaleEmail: "wholesale@auraapparel.com",
  address: "740 Fashion Avenue, 14th Floor, New York, NY 10018",
  socials: {
    instagram: "https://instagram.com/auraapparel",
    facebook: "https://facebook.com/auraapparel",
    linkedin: "https://linkedin.com/company/auraapparel",
  },
};

export const CATEGORIES = [
  {
    name: "Men",
    slug: "men",
    image: "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?q=80&w=900&auto=format&fit=crop",
    subCategories: [
      "Shirts",
      "T-Shirts & Polos",
      "Pants & Chinos",
      "Jeans",
      "Jackets & Blazers",
      "Knitwear & Hoodies",
      "Shoes",
      "Accessories",
    ],
  },
  {
    name: "Women",
    slug: "women",
    image: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=900&auto=format&fit=crop",
    subCategories: [
      "Dresses & Jumpsuits",
      "Kurtis & Tunics",
      "Tops & Blouses",
      "Pants & Trousers",
      "Jeans",
      "Jackets & Coats",
      "Shoes",
      "Bags & Accessories",
    ],
  },
  {
    name: "Kids",
    slug: "kids",
    image: "https://images.unsplash.com/photo-1514090458221-65bb69cf63e6?q=80&w=900&auto=format&fit=crop",
    subCategories: [
      "Boys Clothing",
      "Girls Clothing",
      "Infants & Toddlers",
      "School Uniforms",
      "Jackets & Outerwear",
      "Footwear",
      "Accessories",
    ],
  },
] as const;

export const STANDARD_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"] as const;

export const STANDARD_COLORS = [
  { name: "Jet Black", hex: "#111111" },
  { name: "Crisp White", hex: "#FFFFFF" },
  { name: "Navy Blue", hex: "#1B2A4A" },
  { name: "Heather Gray", hex: "#8E9196" },
  { name: "Desert Sand", hex: "#D2BBA0" },
  { name: "Olive Green", hex: "#4B5320" },
  { name: "Burgundy", hex: "#631A24" },
  { name: "Camel", hex: "#C19A6B" },
] as const;

export const ORDER_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export const PAYMENT_METHODS = [
  { id: "cod", name: "Cash on Delivery (COD)", description: "Pay cash when your package is delivered to your doorstep" },
  { id: "bkash", name: "bKash / Mobile Wallet", description: "Pay securely via your bKash personal or merchant account" },
  { id: "nagad", name: "Nagad Mobile Banking", description: "Instant mobile payment via Nagad wallet" },
  { id: "stripe", name: "Credit / Debit Card (Stripe)", description: "Secure global payment with Visa, MasterCard, or Amex" },
  { id: "bank_transfer", name: "Direct Corporate Bank Wire", description: "B2B wire transfer for bulk runs & commercial accounts" },
] as const;

export const BD_DISTRICTS = [
  "Dhaka (Inside City - ৳60)",
  "Dhaka Suburbs (Savar, Gazipur, Narayanganj - ৳100)",
  "Chittagong (৳120)",
  "Sylhet (৳120)",
  "Rajshahi (৳120)",
  "Khulna (৳120)",
  "Barisal (৳120)",
  "Rangpur (৳120)",
  "Mymensingh (৳120)",
  "Comilla (৳120)",
  "Other National District (৳120)",
  "International / Export",
] as const;

export const BULK_QUOTE_STATUSES = [
  "pending",
  "quoted",
  "negotiating",
  "accepted",
  "rejected",
  "expired",
] as const;

