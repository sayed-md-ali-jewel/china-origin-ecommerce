import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ICartItem, IBulkTier } from "@/types";

interface CartState {
  items: ICartItem[];
  couponCode: string;
  discountAmount: number;
  fbtSourceProductId: string;
  isCartDrawerOpen: boolean;
  
  // Actions
  addItem: (item: Omit<ICartItem, "activePrice">) => void;
  buyNowItem: (item: Omit<ICartItem, "activePrice">) => void;
  removeItem: (productId: string, size: string, color: string) => void;
  updateQuantity: (productId: string, size: string, color: string, quantity: number) => void;
  removeCombo: (bundleId: string) => void;
  updateComboQuantity: (bundleId: string, delta: number) => void;
  clearCart: () => void;
  setCoupon: (code: string, discount: number) => void;
  removeCoupon: () => void;
  setFbtSourceProductId: (id: string) => void;
  toggleCartDrawer: (open?: boolean) => void;
  
  // Computed getters
  getItemCount: () => number;
  getSubtotal: () => number;
  getTotalPrice: () => number;
}

function calculateTierPrice(basePrice: number, quantity: number, tiers: IBulkTier[] = []): number {
  if (!tiers || tiers.length === 0) return basePrice;
  const sortedTiers = [...tiers].sort((a, b) => b.minQty - a.minQty);
  const matched = sortedTiers.find((tier) => {
    const max = tier.maxQty && tier.maxQty > 0 ? tier.maxQty : Infinity;
    return quantity >= tier.minQty && quantity <= max;
  });
  return matched ? matched.pricePerUnit : basePrice;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      couponCode: "",
      discountAmount: 0,
      fbtSourceProductId: "",
      isCartDrawerOpen: false,

      addItem: (newItem) => {
        set((state) => {
          const existingIndex = state.items.findIndex(
            (item) =>
              item.productId === newItem.productId &&
              item.size === newItem.size &&
              item.color === newItem.color &&
              (item.fbtBundleId || "") === (newItem.fbtBundleId || "") &&
              Boolean(item.isFbtBundle) === Boolean(newItem.isFbtBundle)
          );

          let updatedItems = [...state.items];

          if (existingIndex > -1) {
            const currentItem = updatedItems[existingIndex];
            const newQty = currentItem.quantity + newItem.quantity;
            const activePrice = newItem.isBulkAvailable
              ? calculateTierPrice(newItem.basePrice, newQty, newItem.bulkPricing)
              : newItem.basePrice;

            updatedItems[existingIndex] = {
              ...currentItem,
              quantity: newQty,
              activePrice,
              isFbtBundle: newItem.isFbtBundle || currentItem.isFbtBundle,
              fbtBundleId: newItem.fbtBundleId ?? currentItem.fbtBundleId,
              fbtDiscountPercent: newItem.fbtDiscountPercent ?? currentItem.fbtDiscountPercent,
            };
          } else {
            const activePrice = newItem.isBulkAvailable
              ? calculateTierPrice(newItem.basePrice, newItem.quantity, newItem.bulkPricing)
              : newItem.basePrice;

            updatedItems.push({
              ...newItem,
              activePrice,
            });
          }

          return { items: updatedItems, isCartDrawerOpen: true };
        });
      },

      buyNowItem: (newItem) => {
        set((state) => {
          const existingIndex = state.items.findIndex(
            (item) =>
              item.productId === newItem.productId &&
              item.size === newItem.size &&
              item.color === newItem.color &&
              (item.fbtBundleId || "") === (newItem.fbtBundleId || "") &&
              Boolean(item.isFbtBundle) === Boolean(newItem.isFbtBundle)
          );

          const activePrice = newItem.isBulkAvailable
            ? calculateTierPrice(newItem.basePrice, newItem.quantity, newItem.bulkPricing)
            : newItem.basePrice;

          let updatedItems = [...state.items];

          if (existingIndex > -1) {
            updatedItems[existingIndex] = {
              ...newItem,
              activePrice,
            };
          } else {
            updatedItems.push({
              ...newItem,
              activePrice,
            });
          }

          return { items: updatedItems, isCartDrawerOpen: false };
        });
      },

      removeItem: (productId, size, color) => {
        set((state) => ({
          items: state.items.filter(
            (item) =>
              !(
                item.productId === productId &&
                item.size === size &&
                item.color === color &&
                !item.isFbtBundle
              )
          ),
        }));
      },

      updateQuantity: (productId, size, color, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId, size, color);
          return;
        }

        set((state) => {
          const updatedItems = state.items.map((item) => {
            if (
              item.productId === productId &&
              item.size === size &&
              item.color === color &&
              !item.isFbtBundle
            ) {
              const activePrice = item.isBulkAvailable
                ? calculateTierPrice(item.basePrice, quantity, item.bulkPricing)
                : item.basePrice;

              return {
                ...item,
                quantity,
                activePrice,
              };
            }
            return item;
          });

          return { items: updatedItems };
        });
      },

      removeCombo: (bundleId) => {
        set((state) => ({
          items: state.items.filter((item) => {
            if (!item.isFbtBundle) return true;
            const key = item.fbtBundleId || "__legacy_fbt__";
            return key !== bundleId;
          }),
        }));
      },

      updateComboQuantity: (bundleId, delta) => {
        set((state) => {
          const updatedItems: ICartItem[] = [];
          for (const item of state.items) {
            const key = item.isFbtBundle ? item.fbtBundleId || "__legacy_fbt__" : null;
            if (key === bundleId) {
              const nextQty = item.quantity + delta;
              if (nextQty <= 0) {
                continue;
              }
              const activePrice = item.isBulkAvailable
                ? calculateTierPrice(item.basePrice, nextQty, item.bulkPricing)
                : item.basePrice;
              updatedItems.push({
                ...item,
                quantity: nextQty,
                activePrice,
              });
            } else {
              updatedItems.push(item);
            }
          }
          return { items: updatedItems };
        });
      },

      clearCart: () => {
        set({ items: [], couponCode: "", discountAmount: 0, fbtSourceProductId: "" });
      },

      setCoupon: (code, discount) => {
        set({ couponCode: code, discountAmount: discount });
      },

      removeCoupon: () => {
        set({ couponCode: "", discountAmount: 0 });
      },

      setFbtSourceProductId: (id) => {
        set({ fbtSourceProductId: id });
      },

      toggleCartDrawer: (open) => {
        set((state) => ({
          isCartDrawerOpen: open !== undefined ? open : !state.isCartDrawerOpen,
        }));
      },

      getItemCount: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0);
      },

      getSubtotal: () => {
        return get().items.reduce(
          (total, item) => total + item.activePrice * item.quantity,
          0
        );
      },

      getTotalPrice: () => {
        const subtotal = get().getSubtotal();
        const discount = get().discountAmount;
        const shipping = subtotal > 150 || subtotal === 0 ? 0 : 15;
        return Math.max(0, subtotal - discount + shipping);
      },
    }),
    {
      name: "aura-apparel-cart-storage",
      skipHydration: false,
    }
  )
);

