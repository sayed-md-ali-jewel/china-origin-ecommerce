import { IBulkTier, IBulkTierDiscount, IProduct, IProductColor, IProductSize, IProductVariant, IUser } from "@/types";

export interface PriceCalculationResult {
  unitPrice: number;
  totalPrice: number;
  tierApplied?: IBulkTier;
  isBulkRate: boolean;
  savings: number;
  isWholesaleCustomer: boolean;
  wholesaleDiscountPercent: number;
  meetsMoq: boolean;
  moq: number;
}

/**
 * Pure function to resolve unit price for a given product, color, and size.
 * Priority:
 * 1. Color + Size override (from variants)
 * 2. Size override
 * 3. Color override
 * 4. Product base price (or sale price if on discount)
 * 
 * If no override is set, the base price applies to all colors/sizes automatically.
 */
export function resolvePrice(
  product: {
    price?: number;
    discountPrice?: number;
    basePrice?: number;
    salePrice?: number | null;
    variants?: IProductVariant[];
    colors?: (IProductColor | string)[];
    sizes?: (IProductSize | string)[];
    colorPriceOverrides?: { colorId: string; priceOverride: number }[];
    sizePriceOverrides?: { size: string; priceOverride: number }[];
  },
  colorId?: string | null,
  size?: string | null
): number {
  if (!product) return 0;

  const normalizedColor = (colorId || "").trim().toLowerCase();
  const normalizedSize = (size || "").trim().toLowerCase();

  // Find color object if colors array contains objects
  let matchedColorObj: IProductColor | undefined;
  if (product.colors && Array.isArray(product.colors)) {
    for (const c of product.colors) {
      if (typeof c === "object" && c !== null) {
        const idMatch = c._id && c._id.toString().toLowerCase() === normalizedColor;
        const nameMatch = c.name && c.name.toLowerCase() === normalizedColor;
        if (idMatch || nameMatch) {
          matchedColorObj = c;
          break;
        }
      }
    }
  }

  // 1. Color + Size override (from variants)
  if (product.variants && Array.isArray(product.variants) && (normalizedColor || normalizedSize)) {
    const matchedVariant = product.variants.find((v) => {
      const vSizeMatch = !normalizedSize || v.size.toLowerCase() === normalizedSize;
      const vColorId = (v.colorId || "").toString().toLowerCase();
      const vColorMatch =
        !normalizedColor ||
        vColorId === normalizedColor ||
        (matchedColorObj?._id && vColorId === matchedColorObj._id.toString().toLowerCase()) ||
        (matchedColorObj?.name && vColorId === matchedColorObj.name.toLowerCase());
      return vSizeMatch && vColorMatch;
    });

    if (
      matchedVariant &&
      typeof matchedVariant.priceOverride === "number" &&
      matchedVariant.priceOverride > 0
    ) {
      return matchedVariant.priceOverride;
    }
  }

  // 2. Size override
  if (normalizedSize) {
    // Check sizePriceOverrides list
    if (product.sizePriceOverrides && Array.isArray(product.sizePriceOverrides)) {
      const sizeOverride = product.sizePriceOverrides.find(
        (s) => s.size.toLowerCase() === normalizedSize && typeof s.priceOverride === "number" && s.priceOverride > 0
      );
      if (sizeOverride) return sizeOverride.priceOverride;
    }

    // Check sizes array for size object with priceOverride
    if (product.sizes && Array.isArray(product.sizes)) {
      for (const s of product.sizes) {
        if (typeof s === "object" && s !== null && s.name.toLowerCase() === normalizedSize) {
          if (typeof s.priceOverride === "number" && s.priceOverride > 0) {
            return s.priceOverride;
          }
        }
      }
    }
  }

  // 3. Color override
  if (normalizedColor) {
    // Check colorPriceOverrides list
    if (product.colorPriceOverrides && Array.isArray(product.colorPriceOverrides)) {
      const colorOverride = product.colorPriceOverrides.find((c) => {
        const cId = c.colorId.toLowerCase();
        return (
          cId === normalizedColor ||
          (matchedColorObj?._id && cId === matchedColorObj._id.toString().toLowerCase()) ||
          (matchedColorObj?.name && cId === matchedColorObj.name.toLowerCase())
        );
      });
      if (colorOverride && typeof colorOverride.priceOverride === "number" && colorOverride.priceOverride > 0) {
        return colorOverride.priceOverride;
      }
    }

    // Check matched color object directly
    if (
      matchedColorObj &&
      typeof matchedColorObj.priceOverride === "number" &&
      matchedColorObj.priceOverride > 0
    ) {
      return matchedColorObj.priceOverride;
    }
  }

  // 4. Product base price (or sale price)
  const base = typeof product.basePrice === "number" && product.basePrice > 0
    ? product.basePrice
    : product.price ?? 0;

  const sale = typeof product.salePrice === "number" && product.salePrice > 0
    ? product.salePrice
    : typeof product.discountPrice === "number" && product.discountPrice > 0 && product.discountPrice < base
    ? product.discountPrice
    : null;

  if (sale !== null && sale < base) {
    return sale;
  }

  return base;
}

/**
 * Calculates discount percent and final price using bulk discount tiers:
 * bulkTiers: [{ minQty: 10, discountPercent: 5 }, { minQty: 50, discountPercent: 10 }, ...]
 */
export function calculateBulkTierDiscount(
  unitPrice: number,
  totalQty: number,
  bulkTiers?: IBulkTierDiscount[]
): {
  discountPercent: number;
  discountedUnitPrice: number;
  totalPrice: number;
  tierApplied?: IBulkTierDiscount;
} {
  if (!bulkTiers || !Array.isArray(bulkTiers) || bulkTiers.length === 0 || totalQty <= 0) {
    return {
      discountPercent: 0,
      discountedUnitPrice: unitPrice,
      totalPrice: Math.round(unitPrice * totalQty * 100) / 100,
    };
  }

  // Sort descending by minQty to find highest qualifying tier
  const sortedTiers = [...bulkTiers].sort((a, b) => b.minQty - a.minQty);
  const matchedTier = sortedTiers.find((t) => totalQty >= t.minQty);

  if (!matchedTier || matchedTier.discountPercent <= 0) {
    return {
      discountPercent: 0,
      discountedUnitPrice: unitPrice,
      totalPrice: Math.round(unitPrice * totalQty * 100) / 100,
    };
  }

  const discountPercent = Math.min(100, Math.max(0, matchedTier.discountPercent));
  const discountedUnitPrice = Math.round(unitPrice * (1 - discountPercent / 100) * 100) / 100;
  const totalPrice = Math.round(discountedUnitPrice * totalQty * 100) / 100;

  return {
    discountPercent,
    discountedUnitPrice,
    totalPrice,
    tierApplied: matchedTier,
  };
}

/**
 * Computes the unit price and total price for a product given quantity and buyer profile.
 * Server-side source of truth.
 */
export function calculateProductPrice(
  product: Pick<IProduct, "price" | "discountPrice" | "bulkPricing" | "moq" | "isBulkAvailable">,
  quantity: number,
  user?: Partial<IUser> | null
): PriceCalculationResult {
  const baseRetailPrice = product.discountPrice && product.discountPrice > 0 
    ? product.discountPrice 
    : product.price;

  const moq = product.moq || 1;
  const meetsMoq = !product.isBulkAvailable || quantity >= moq;

  // Check if buyer has approved wholesale status or custom discount
  const isApprovedWholesale = user?.accountType === "wholesale" && user?.wholesaleStatus === "approved";
  const customDiscountPercent = user?.customDiscount || 0;

  // Check volume bulk pricing tiers if available and quantity satisfies tier
  let matchingTier: IBulkTier | undefined;
  if (product.isBulkAvailable && product.bulkPricing && product.bulkPricing.length > 0) {
    // Sort tiers descending by minQty to find highest qualifying tier
    const sortedTiers = [...product.bulkPricing].sort((a, b) => b.minQty - a.minQty);
    matchingTier = sortedTiers.find((tier) => {
      const max = tier.maxQty && tier.maxQty > 0 ? tier.maxQty : Infinity;
      return quantity >= tier.minQty && quantity <= max;
    });
  }

  let finalUnitPrice = matchingTier ? matchingTier.pricePerUnit : baseRetailPrice;
  let isBulkRate = !!matchingTier;

  // If approved wholesale customer without a specific bulk tier, apply standard wholesale discount (e.g. 20%) or customDiscount
  let wholesaleDiscountPercent = 0;
  if (isApprovedWholesale) {
    wholesaleDiscountPercent = customDiscountPercent > 0 ? customDiscountPercent : 20; // 20% default wholesale base discount
    const wholesalePrice = baseRetailPrice * (1 - wholesaleDiscountPercent / 100);

    // Wholesale buyers get either their wholesale negotiated rate or the bulk tier rate, whichever is better
    if (wholesalePrice < finalUnitPrice) {
      finalUnitPrice = Math.round(wholesalePrice * 100) / 100;
      isBulkRate = true;
    }
  }

  // Ensure price never falls below zero
  finalUnitPrice = Math.max(0, Math.round(finalUnitPrice * 100) / 100);
  const totalPrice = Math.round(finalUnitPrice * quantity * 100) / 100;
  const normalTotalPrice = Math.round(baseRetailPrice * quantity * 100) / 100;
  const savings = Math.max(0, Math.round((normalTotalPrice - totalPrice) * 100) / 100);

  return {
    unitPrice: finalUnitPrice,
    totalPrice,
    tierApplied: matchingTier,
    isBulkRate,
    savings,
    isWholesaleCustomer: isApprovedWholesale,
    wholesaleDiscountPercent,
    meetsMoq,
    moq,
  };
}

/**
 * Calculates advance payment amount and remaining balance for bulk orders
 */
export function calculateAdvanceAndBalance(
  totalAmount: number,
  advancePercent: number = 40
): { advanceAmount: number; balanceDue: number; advancePercent: number } {
  const percent = Math.min(100, Math.max(10, advancePercent));
  const advanceAmount = Math.round(((totalAmount * percent) / 100) * 100) / 100;
  const balanceDue = Math.max(0, Math.round((totalAmount - advanceAmount) * 100) / 100);

  return {
    advanceAmount,
    balanceDue,
    advancePercent: percent,
  };
}

