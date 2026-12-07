"use client";

import { useEffect } from "react";
import { useCartStore } from "@/store/useCartStore";

export function ClearCartOnSuccess({ active }: { active: boolean }) {
  const clearCart = useCartStore((s) => s.clearCart);

  useEffect(() => {
    if (!active) return;
    clearCart();
    try {
      sessionStorage.removeItem("aura_checkout_draft_v1");
    } catch {
      // Ignore
    }
  }, [active, clearCart]);

  return null;
}
