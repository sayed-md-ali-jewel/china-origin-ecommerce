import { IBulkTierDiscount } from "@/types";

export interface ComputedTierRow {
  originalIndex: number;
  tierNumber: number;
  minQty: number;
  maxQty: number | null;
  rangeLabel: string;
  discountPercent: number;
  unitPrice: number;
  totalAtStart: number;
  savingsPerUnit: number;
  savingsAtStart: number;
  profitPerUnit: number | null;
  issues: string[];
  hasError: boolean;
}

export function sortTiersByQty(tiers: IBulkTierDiscount[]): IBulkTierDiscount[] {
  return [...tiers].sort((a, b) => (a.minQty || 0) - (b.minQty || 0));
}

export function computeTierRows(
  tiers: IBulkTierDiscount[],
  retailPrice: number,
  costPrice: number,
  moq: number
): ComputedTierRow[] {
  const indexed = tiers.map((t, originalIndex) => ({ ...t, originalIndex }));
  indexed.sort((a, b) => (a.minQty || 0) - (b.minQty || 0));

  const qtyCounts = new Map<number, number>();
  indexed.forEach((t) => {
    qtyCounts.set(t.minQty, (qtyCounts.get(t.minQty) || 0) + 1);
  });

  return indexed.map((tier, idx) => {
    const nextTier = indexed[idx + 1];
    const maxQty = nextTier ? Math.max(tier.minQty, nextTier.minQty - 1) : null;
    const rangeLabel = maxQty !== null ? `${tier.minQty} – ${maxQty} pcs` : `${tier.minQty}+ pcs`;

    const clampedDiscount = Math.max(0, tier.discountPercent || 0);
    const unitPrice = Math.max(0, Math.round(retailPrice * (1 - clampedDiscount / 100)));
    const totalAtStart = unitPrice * Math.max(0, tier.minQty || 0);
    const savingsPerUnit = Math.max(0, retailPrice - unitPrice);
    const savingsAtStart = savingsPerUnit * Math.max(0, tier.minQty || 0);
    const profitPerUnit = costPrice > 0 ? unitPrice - costPrice : null;

    const issues: string[] = [];
    let hasError = false;

    if ((qtyCounts.get(tier.minQty) || 0) > 1) {
      issues.push("Duplicate quantity");
      hasError = true;
    }
    if (tier.minQty <= 0) {
      issues.push("Quantity must be > 0");
      hasError = true;
    }
    if (idx === 0 && moq > 0 && tier.minQty < moq) {
      issues.push(`Starts below MOQ (${moq} pcs)`);
    }
    if (idx > 0 && tier.discountPercent <= indexed[idx - 1].discountPercent) {
      issues.push("Discount should increase with quantity");
    }
    if (tier.discountPercent > 100) {
      issues.push("Discount cannot exceed 100%");
      hasError = true;
    }
    if (profitPerUnit !== null && profitPerUnit < 0) {
      issues.push(`Below cost, loss of ৳${Math.abs(profitPerUnit).toLocaleString()} per pc`);
      hasError = true;
    }

    return {
      originalIndex: tier.originalIndex,
      tierNumber: idx + 1,
      minQty: tier.minQty,
      maxQty,
      rangeLabel,
      discountPercent: tier.discountPercent,
      unitPrice,
      totalAtStart,
      savingsPerUnit,
      savingsAtStart,
      profitPerUnit,
      issues,
      hasError,
    };
  });
}

export function calculateWholesaleQuote(
  qty: number,
  tiers: IBulkTierDiscount[],
  retailPrice: number,
  costPrice: number
) {
  const safeQty = Math.max(0, qty || 0);
  const sorted = sortTiersByQty(tiers);
  let matchedIdx = -1;
  for (let i = 0; i < sorted.length; i++) {
    if (safeQty >= sorted[i].minQty) {
      matchedIdx = i;
    }
  }
  const discountPercent = matchedIdx >= 0 ? sorted[matchedIdx].discountPercent : 0;
  const unitPrice = Math.max(0, Math.round(retailPrice * (1 - discountPercent / 100)));
  const total = unitPrice * safeQty;
  const savings = Math.max(0, retailPrice - unitPrice) * safeQty;
  const profit = costPrice > 0 ? (unitPrice - costPrice) * safeQty : null;

  return {
    tierNumber: matchedIdx >= 0 ? matchedIdx + 1 : null,
    discountPercent,
    unitPrice,
    total,
    savings,
    profit,
  };
}

export function formatPrePackString(counts: Record<string, number>): string {
  const entries = Object.entries(counts).filter(([, qty]) => qty > 0);
  if (entries.length === 0) return "";
  const total = entries.reduce((sum, [, qty]) => sum + qty, 0);
  const ratio = entries.map(([size, qty]) => `${qty}${size}`).join("-");
  return `${total} pcs: ${ratio} pre-pack`;
}

export function parsePrePackTotal(text: string): number {
  const match = text.match(/^(\d+)\s*pcs/i);
  if (match) return parseInt(match[1], 10) || 0;
  return 0;
}
