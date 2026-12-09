import { create } from "zustand";
import { persist } from "zustand/middleware";
import { IProduct } from "@/types";

interface WishlistState {
  guestIds: string[];
  authIds: string[];
  authProducts: IProduct[];
  syncedUserId: string | null;
  isSyncing: boolean;

  syncWithSession: (userId: string | null) => Promise<void>;
  toggleItem: (
    productId: string,
    isAuthenticated: boolean
  ) => Promise<{ isWishlisted: boolean; error?: string }>;
  removeItem: (productId: string, isAuthenticated: boolean) => Promise<void>;
  isWishlisted: (productId: string, isAuthenticated: boolean) => boolean;
  getIds: (isAuthenticated: boolean) => string[];
  getCount: (isAuthenticated: boolean) => number;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      guestIds: [],
      authIds: [],
      authProducts: [],
      syncedUserId: null,
      isSyncing: false,

      syncWithSession: async (userId) => {
        if (!userId) {
          if (get().syncedUserId !== null || get().authIds.length > 0) {
            set({ syncedUserId: null, authIds: [], authProducts: [], isSyncing: false });
          }
          return;
        }

        const { syncedUserId, isSyncing, guestIds } = get();
        if (isSyncing) return;
        if (syncedUserId === userId && guestIds.length === 0) return;

        set({ isSyncing: true });
        try {
          let res: Response;
          if (guestIds.length > 0) {
            res = await fetch("/api/wishlist", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ productIds: guestIds }),
            });
          } else {
            res = await fetch("/api/wishlist?idsOnly=true");
          }

          if (res.ok) {
            const data = await res.json();
            set({
              authIds: Array.isArray(data.ids) ? data.ids : [],
              authProducts: Array.isArray(data.wishlist) ? data.wishlist : get().authProducts,
              guestIds: guestIds.length > 0 ? [] : get().guestIds,
              syncedUserId: userId,
            });
          }
        } catch {
          // Keep existing state gracefully
        } finally {
          set({ isSyncing: false });
        }
      },

      toggleItem: async (productId, isAuthenticated) => {
        if (!isAuthenticated) {
          const current = get().guestIds;
          const exists = current.includes(productId);
          const next = exists
            ? current.filter((id) => id !== productId)
            : [...current, productId];
          set({ guestIds: next });
          return { isWishlisted: !exists };
        }

        // Optimistic update for authenticated user
        const prevIds = get().authIds;
        const prevProducts = get().authProducts;
        const wasWishlisted = prevIds.includes(productId);
        const optimisticIds = wasWishlisted
          ? prevIds.filter((id) => id !== productId)
          : [...prevIds, productId];
        const optimisticProducts = wasWishlisted
          ? prevProducts.filter((p) => String(p._id) !== productId)
          : prevProducts;

        set({ authIds: optimisticIds, authProducts: optimisticProducts });

        try {
          const res = await fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId }),
          });
          const data = await res.json();
          if (!res.ok) {
            set({ authIds: prevIds, authProducts: prevProducts });
            return { isWishlisted: wasWishlisted, error: data.error || "Failed to update wishlist" };
          }

          if (Array.isArray(data.ids)) {
            set({ authIds: data.ids });
          }
          return { isWishlisted: Boolean(data.isWishlisted) };
        } catch {
          set({ authIds: prevIds, authProducts: prevProducts });
          return { isWishlisted: wasWishlisted, error: "Network error updating wishlist" };
        }
      },

      removeItem: async (productId, isAuthenticated) => {
        if (!isAuthenticated) {
          set({ guestIds: get().guestIds.filter((id) => id !== productId) });
          return;
        }

        const prevIds = get().authIds;
        const prevProducts = get().authProducts;
        set({
          authIds: prevIds.filter((id) => id !== productId),
          authProducts: prevProducts.filter((p) => String(p._id) !== productId),
        });

        try {
          const res = await fetch(`/api/wishlist?productId=${encodeURIComponent(productId)}`, {
            method: "DELETE",
          });
          if (!res.ok) {
            set({ authIds: prevIds, authProducts: prevProducts });
          }
        } catch {
          set({ authIds: prevIds, authProducts: prevProducts });
        }
      },

      isWishlisted: (productId, isAuthenticated) => {
        const ids = isAuthenticated ? get().authIds : get().guestIds;
        return ids.includes(productId);
      },

      getIds: (isAuthenticated) => {
        return isAuthenticated ? get().authIds : get().guestIds;
      },

      getCount: (isAuthenticated) => {
        return (isAuthenticated ? get().authIds : get().guestIds).length;
      },
    }),
    {
      name: "storefront-wishlist-storage",
      partialize: (state) => ({ guestIds: state.guestIds }),
    }
  )
);
