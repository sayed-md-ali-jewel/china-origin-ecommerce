import { ICartItem } from "@/types";

export type CartDisplayEntry =
  | {
      type: "single";
      key: string;
      item: ICartItem;
    }
  | {
      type: "combo";
      key: string;
      bundleId: string;
      items: ICartItem[];
      quantity: number;
      discountPercent: number;
      totalPrice: number;
      unitComboPrice: number;
    };

export function getItemBundleKey(item: ICartItem): string | null {
  if (!item.isFbtBundle) return null;
  return item.fbtBundleId || "__legacy_fbt__";
}

export function groupCartItems(items: ICartItem[]): CartDisplayEntry[] {
  const entries: CartDisplayEntry[] = [];
  const comboMap = new Map<string, ICartItem[]>();

  for (const item of items) {
    const bundleKey = getItemBundleKey(item);
    if (bundleKey) {
      const existing = comboMap.get(bundleKey);
      if (existing) {
        existing.push(item);
      } else {
        const list = [item];
        comboMap.set(bundleKey, list);
        // Reserve position in entries
        entries.push({
          type: "combo",
          key: `combo-${bundleKey}`,
          bundleId: bundleKey,
          items: list,
          quantity: item.quantity,
          discountPercent: item.fbtDiscountPercent || 0,
          totalPrice: 0,
          unitComboPrice: 0,
        });
      }
    } else {
      entries.push({
        type: "single",
        key: `${item.productId}-${item.size}-${item.color}`,
        item,
      });
    }
  }

  for (const entry of entries) {
    if (entry.type === "combo") {
      const totalPrice = entry.items.reduce(
        (sum, it) => sum + it.activePrice * it.quantity,
        0
      );
      const unitComboPrice = entry.items.reduce(
        (sum, it) => sum + it.activePrice,
        0
      );
      const maxDiscount = entry.items.reduce(
        (max, it) => Math.max(max, it.fbtDiscountPercent || 0),
        0
      );
      entry.quantity = entry.items[0]?.quantity || 1;
      entry.totalPrice = totalPrice;
      entry.unitComboPrice = unitComboPrice;
      entry.discountPercent = maxDiscount;
    }
  }

  return entries;
}
