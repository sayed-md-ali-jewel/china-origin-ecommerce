export type Role = "user" | "admin" | "manager" | "sales_staff";
export type AccountType = "retail" | "wholesale";
export type WholesaleStatus = "none" | "pending" | "approved" | "rejected";

export interface IAddress {
  _id?: string;
  label?: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault?: boolean;
}

export interface IUser {
  _id: string;
  name: string;
  email: string;
  password?: string;
  role: Role;
  phone?: string;
  addresses: IAddress[];
  wishlist: string[]; // Product IDs
  accountType: AccountType;
  businessName?: string;
  taxId?: string; // BIN / TIN / Tax ID
  wholesaleStatus: WholesaleStatus;
  customDiscount?: number; // e.g. 15 for 15% extra discount
  createdAt: string | Date;
  updatedAt?: string | Date;
}

export interface IBulkTier {
  minQty: number;
  maxQty: number; // 0 or 999999 for unbounded
  pricePerUnit: number;
}

export interface IBulkTierDiscount {
  minQty: number;
  discountPercent: number; // e.g. 10+ = 5%
}

export interface IProductColor {
  _id?: string;
  name: string;
  hex: string;
  images: string[];
  order: number;
  priceOverride?: number | null;
}

export interface IProductSize {
  _id?: string;
  name: string;
  order: number;
  priceOverride?: number | null;
}

export interface IProductVariant {
  _id?: string;
  sku: string;
  colorId: string; // matches color._id or color.name
  size: string;
  priceOverride?: number | null;
  stock: number;
}

export interface IProductMedia {
  _id?: string;
  type: "image" | "video";
  url: string;
  provider: "upload" | "youtube" | "vimeo";
  poster?: string;
  colorId?: string;
  order: number;
  isCover?: boolean;
}

export interface IStockVariant {
  size: string;
  color: string;
  stock: number;
}

export interface IProduct {
  _id: string;
  title: string;
  slug: string;
  description: string;
  category: "men" | "women" | "kids";
  subCategory: string;
  brand: string;
  price: number;
  discountPrice?: number;
  basePrice?: number;
  salePrice?: number;
  purchasePrice?: number;
  images: string[];
  media?: IProductMedia[];
  sizes: (IProductSize | string)[];
  colors: (IProductColor | string)[];
  variants?: IProductVariant[];
  variantsStock?: IStockVariant[];
  colorPriceOverrides?: { colorId: string; priceOverride: number }[];
  sizePriceOverrides?: { size: string; priceOverride: number }[];
  tags: string[];
  isFeatured: boolean;
  isNewArrival: boolean;
  isActive?: boolean;
  styleId?: string;
  brandLogo?: string;
  fabricSpecs?: string;
  fitGuide?: string;
  sizeGuide?: string;
  customSizeGuide?: {
    headers: string[];
    rows: string[][];
  };
  bulletPoints?: string[];
  frequentlyBoughtTogether?: string[];
  fbtDiscountPercent?: number;
  ratingAvg: number;
  ratingCount: number;
  bulkPricing: IBulkTier[];
  bulkTiers?: IBulkTierDiscount[];
  moq: number; // Minimum Order Quantity for bulk
  isBulkAvailable: boolean;
  sizeSetPacks?: string; // e.g. "6 pcs: S-M-L-XL mix"
  createdAt: string | Date;
  updatedAt?: string | Date;
}

export interface IOrderItem {
  product: string | IProduct;
  productId?: string;
  title: string;
  slug: string;
  image: string;
  price: number;
  unitPrice?: number;
  quantity: number;
  qty?: number;
  size: string;
  color: string;
  colorName?: string;
  sku?: string;
  styleId?: string;
  purchasePrice?: number;
  isBulkTierApplied?: boolean;
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "packed"
  | "shipped"
  | "delivered"
  | "completed"
  | "cancelled"
  | "failed";
export type PaymentStatus = "pending" | "paid" | "partial" | "refunded" | "failed" | "cancelled";
export type OrderType = "retail" | "bulk";
export type SalesChannel = "online" | "offline";

export interface IOrder {
  _id: string;
  orderNumber: string;
  user?: string | IUser;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  items: IOrderItem[];
  shippingAddress: IAddress & {
    fullName?: string;
    companyName?: string;
    phone?: string;
  };
  billingAddress?: IAddress & {
    fullName?: string;
    companyName?: string;
    phone?: string;
  };
  paymentMethod: "sslcommerz" | "stripe" | "bank_transfer" | "cod" | "bkash" | "nagad" | "cash" | "card" | "other";
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  orderType: OrderType;
  salesChannel?: SalesChannel;
  quoteId?: string | IBulkQuote;
  advancePaid?: number;
  dueBalance?: number;
  invoiceNumber: string;
  subtotal: number;
  shippingFee: number;
  taxAmount?: number;
  discountAmount: number;
  refundAmount?: number;
  isReturned?: boolean;
  returnReason?: string;
  totalPrice: number;
  couponCode?: string;
  notes?: string;
  packingInstructions?: string;
  deliveryInstructions?: string;
  poNumber?: string;
  shippingMethod?: string;
  shippedAt?: string | Date;
  estimatedDeliveryDate?: string | Date;
  deliveredAt?: string | Date;
  cancellationReason?: string;
  cancelledBy?: string;
  cancelledAt?: string | Date;
  refundReason?: string;
  refundMethod?: string;
  refundTransactionId?: string;
  refundDate?: string | Date;
  adminNotes?: {
    text: string;
    authorName: string;
    authorRole: string;
    createdAt: string | Date;
  }[];
  activityTimeline?: {
    type: string;
    description: string;
    actorName: string;
    actorRole: string;
    createdAt: string | Date;
    metadata?: Record<string, any>;
  }[];
  courierProvider?: "steadfast" | "pathao" | "";
  courierConsignmentId?: string;
  courierTrackingCode?: string;
  courierStatus?: string;
  createdBy?: string;
  createdAt: string | Date;
  updatedAt?: string | Date;
}

export type BulkQuoteStatus =
  | "pending"
  | "quoted"
  | "negotiating"
  | "accepted"
  | "rejected"
  | "expired";

export interface IBulkQuoteItem {
  product: string | IProduct;
  title?: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice?: number;
}

export interface IBulkQuote {
  _id: string;
  quoteNumber: string;
  user?: string | IUser;
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  companyName: string;
  deliveryAddress: string;
  items: IBulkQuoteItem[];
  message?: string;
  expectedDeliveryDate?: string | Date;
  status: BulkQuoteStatus;
  quotedPrice?: number; // Total price provided by admin
  unitPriceOffered?: number;
  adminNote?: string;
  clientFeedback?: string;
  validUntil?: string | Date;
  attachedFile?: string;
  convertedToOrder?: boolean;
  orderId?: string;
  createdAt: string | Date;
  updatedAt?: string | Date;
}

export type BulkRequestStatus =
  | "new"
  | "contacted"
  | "quoted"
  | "confirmed"
  | "rejected";

export interface IBulkRequest {
  _id: string;
  name: string;
  phone: string;
  company?: string;
  product: string | IProduct;
  estimatedQty: number;
  message?: string;
  logoFile?: string;
  status: BulkRequestStatus;
  adminNotes?: string;
  createdAt: string | Date;
  updatedAt?: string | Date;
}

export interface IReview {
  _id: string;
  user: string | { _id: string; name: string };
  product: string;
  rating: number;
  comment: string;
  createdAt: string | Date;
}

export interface ICoupon {
  _id: string;
  code: string;
  discountType: "percentage" | "fixed";
  value: number;
  minPurchase?: number;
  expiry: string | Date;
  usageLimit: number;
  usedCount: number;
  isActive: boolean;
  createdAt: string | Date;
}

export interface IBanner {
  _id: string;
  image: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  promoCode?: string;
  ctaLabel?: string;
  secondaryCtaLabel?: string;
  secondaryCtaLink?: string;
  features?: Array<{ title: string; text: string }>;
  rfqTitle?: string;
  rfqDescription?: string;
  rfqStats?: Array<{ label: string; value: string }>;
  rfqCtaLabel?: string;
  rfqCtaLink?: string;
  link: string;
  position: "hero" | "mid" | "sidebar";
  isActive: boolean;
  order?: number;
}

export interface ICartItem {
  productId: string;
  title: string;
  slug: string;
  image: string;
  basePrice: number;
  activePrice: number;
  quantity: number;
  size: string;
  color: string;
  moq: number;
  bulkPricing: IBulkTier[];
  isBulkAvailable: boolean;
  isFbtBundle?: boolean;
  fbtBundleId?: string;
  fbtDiscountPercent?: number;
}

