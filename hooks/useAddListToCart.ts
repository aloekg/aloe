import { useCallback } from "react";
import type { PickedProduct } from "@/components/ShoppingListMatcher";
import { useCart } from "@/store/cart";
import { useToast } from "@/store/toast";

export function useAddListToCart() {
  const addMany = useCart((s) => s.addMany);
  const show = useToast((s) => s.show);

  return useCallback(
    (products: PickedProduct[]) => {
      // Two lines of a list may name one product.
      const merged = new Map<number, PickedProduct>();
      for (const p of products) {
        const same = merged.get(p.id);
        merged.set(p.id, same ? { ...same, quantity: same.quantity + p.quantity } : p);
      }
      addMany([...merged.values()]);
      show("Добавлено в корзину", "success");
    },
    [addMany, show],
  );
}
