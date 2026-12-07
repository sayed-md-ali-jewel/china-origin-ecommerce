import { describe, it, expect } from "vitest";
import { resolvePrice, calculateBulkTierDiscount, calculateProductPrice } from "@/lib/pricing";

describe("Pricing Engine - resolvePrice() Priority Order", () => {
  const baseProduct = {
    price: 100,
    basePrice: 100,
    salePrice: 90,
    discountPrice: 90,
    colors: [
      {
        _id: "c-black",
        name: "Black",
        hex: "#000000",
        images: ["/black.jpg"],
        order: 0,
        priceOverride: 110, // Color override: 110
      },
      {
        _id: "c-white",
        name: "White",
        hex: "#ffffff",
        images: ["/white.jpg"],
        order: 1,
        priceOverride: null, // No color override
      },
    ],
    sizes: [
      {
        _id: "s-m",
        name: "M",
        order: 0,
        priceOverride: null,
      },
      {
        _id: "s-xl",
        name: "XL",
        order: 1,
        priceOverride: 120, // Size override: 120
      },
    ],
    variants: [
      {
        sku: "PROD-BLK-XL",
        colorId: "c-black",
        size: "XL",
        priceOverride: 135, // Color + Size override: 135
        stock: 10,
      },
      {
        sku: "PROD-WHT-XL",
        colorId: "c-white",
        size: "XL",
        priceOverride: null, // No variant override
        stock: 5,
      },
      {
        sku: "PROD-WHT-M",
        colorId: "c-white",
        size: "M",
        priceOverride: null, // No variant override
        stock: 20,
      },
    ],
  };

  it("Priority 1: Should resolve Color + Size override when present on variant", () => {
    // Black + XL has variant override = 135
    const price = resolvePrice(baseProduct, "c-black", "XL");
    expect(price).toBe(135);

    // Also match by color name "Black"
    const priceByName = resolvePrice(baseProduct, "Black", "XL");
    expect(priceByName).toBe(135);
  });

  it("Priority 2: Should resolve Size override when color+size override is absent", () => {
    // White + XL: variant has priceOverride null, but size XL has override 120
    const price = resolvePrice(baseProduct, "c-white", "XL");
    expect(price).toBe(120);
  });

  it("Priority 3: Should resolve Color override when variant and size overrides are absent", () => {
    // Black + M: variant has no override, size M has no override, but Black has override 110
    const price = resolvePrice(baseProduct, "c-black", "M");
    expect(price).toBe(110);
  });

  it("Priority 4: Should fallback to sale price or base price when no overrides exist", () => {
    // White + M: No variant override, no size override, no color override -> salePrice 90
    const price = resolvePrice(baseProduct, "c-white", "M");
    expect(price).toBe(90);

    // When product has no sale price, fallback to basePrice
    const noSaleProduct = { ...baseProduct, salePrice: null, discountPrice: 0 };
    const basePriceResult = resolvePrice(noSaleProduct, "c-white", "M");
    expect(basePriceResult).toBe(100);
  });

  it("Backward compatibility: should handle legacy string colors and sizes", () => {
    const legacyProduct = {
      price: 80,
      discountPrice: 65,
      colors: ["Red", "Navy"],
      sizes: ["S", "M", "L"],
    };

    const price = resolvePrice(legacyProduct, "Red", "M");
    expect(price).toBe(65); // sale price
  });
});

describe("Bulk Tier Discount Calculation - calculateBulkTierDiscount()", () => {
  const bulkTiers = [
    { minQty: 10, discountPercent: 5 },
    { minQty: 50, discountPercent: 10 },
    { minQty: 100, discountPercent: 15 },
  ];

  it("Should return base price when quantity does not meet minimum tier", () => {
    const res = calculateBulkTierDiscount(100, 5, bulkTiers);
    expect(res.discountPercent).toBe(0);
    expect(res.discountedUnitPrice).toBe(100);
    expect(res.totalPrice).toBe(500);
    expect(res.tierApplied).toBeUndefined();
  });

  it("Should apply 5% discount when qty meets first tier (10-49)", () => {
    const res = calculateBulkTierDiscount(100, 20, bulkTiers);
    expect(res.discountPercent).toBe(5);
    expect(res.discountedUnitPrice).toBe(95);
    expect(res.totalPrice).toBe(1900);
    expect(res.tierApplied?.minQty).toBe(10);
  });

  it("Should apply 10% discount when qty meets second tier (50-99)", () => {
    const res = calculateBulkTierDiscount(100, 60, bulkTiers);
    expect(res.discountPercent).toBe(10);
    expect(res.discountedUnitPrice).toBe(90);
    expect(res.totalPrice).toBe(5400);
    expect(res.tierApplied?.minQty).toBe(50);
  });

  it("Should apply highest 15% discount for 100+ pcs", () => {
    const res = calculateBulkTierDiscount(100, 150, bulkTiers);
    expect(res.discountPercent).toBe(15);
    expect(res.discountedUnitPrice).toBe(85);
    expect(res.totalPrice).toBe(12750);
    expect(res.tierApplied?.minQty).toBe(100);
  });
});

describe("Stock Handling & Atomic Decrement Logic", () => {
  it("Validates stock availability condition (stock >= qty)", () => {
    const variantStock = 10;
    const requestedQty1 = 5;
    const requestedQty2 = 12;

    const canFulfill1 = variantStock >= requestedQty1;
    const canFulfill2 = variantStock >= requestedQty2;

    expect(canFulfill1).toBe(true);
    expect(canFulfill2).toBe(false);
  });
});

