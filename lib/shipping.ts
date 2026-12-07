export interface IDistrictShippingOverride {
  district: string;
  fee: number;
}

export interface IShippingConfig {
  insideDhakaFee: number;
  outsideDhakaFee: number;
  expressFee: number;
  freeShippingThreshold: number; // 0 disables free shipping
  districtOverrides: IDistrictShippingOverride[];
}

export const DEFAULT_SHIPPING_CONFIG: IShippingConfig = {
  insideDhakaFee: 60,
  outsideDhakaFee: 120,
  expressFee: 150,
  freeShippingThreshold: 2500,
  districtOverrides: [],
};

export function normalizeShippingConfig(raw?: Partial<IShippingConfig> | null): IShippingConfig {
  const num = (v: unknown, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : fallback;
  };
  const overrides = Array.isArray(raw?.districtOverrides)
    ? raw!.districtOverrides
        .filter((o) => o && typeof o.district === "string" && o.district.trim())
        .map((o) => ({
          district: o.district.trim(),
          fee: num(o.fee, DEFAULT_SHIPPING_CONFIG.outsideDhakaFee),
        }))
    : [];

  return {
    insideDhakaFee: num(raw?.insideDhakaFee, DEFAULT_SHIPPING_CONFIG.insideDhakaFee),
    outsideDhakaFee: num(raw?.outsideDhakaFee, DEFAULT_SHIPPING_CONFIG.outsideDhakaFee),
    expressFee: num(raw?.expressFee, DEFAULT_SHIPPING_CONFIG.expressFee),
    freeShippingThreshold: num(
      raw?.freeShippingThreshold,
      DEFAULT_SHIPPING_CONFIG.freeShippingThreshold
    ),
    districtOverrides: overrides,
  };
}

export function getDistrictShippingFee(
  district: string,
  config: IShippingConfig = DEFAULT_SHIPPING_CONFIG
): number {
  const clean = (district || "").trim().toLowerCase();
  if (clean && config.districtOverrides?.length) {
    const found = config.districtOverrides.find(
      (o) => o.district.trim().toLowerCase() === clean
    );
    if (found) return Math.max(0, Number(found.fee) || 0);
  }
  return clean === "dhaka" ? config.insideDhakaFee : config.outsideDhakaFee;
}

export function calculateShippingFee(params: {
  district: string;
  subtotal: number;
  deliveryMethod?: "standard" | "express";
  config?: IShippingConfig;
}): number {
  const { district, subtotal, deliveryMethod = "standard", config = DEFAULT_SHIPPING_CONFIG } = params;
  if (subtotal <= 0) return 0;
  if (deliveryMethod === "express") return config.expressFee;
  if (config.freeShippingThreshold > 0 && subtotal >= config.freeShippingThreshold) {
    return 0;
  }
  return getDistrictShippingFee(district, config);
}
