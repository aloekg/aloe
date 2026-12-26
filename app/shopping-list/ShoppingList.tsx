"use client";

import { useRouter } from "next/navigation";
import ShoppingListMatcher from "@/components/ShoppingListMatcher";
import { useAddListToCart } from "@/hooks/useAddListToCart";
import { matchShoppingList } from "./actions";

export default function ShoppingList() {
  const router = useRouter();
  const addToCart = useAddListToCart();

  return (
    <ShoppingListMatcher
      match={matchShoppingList}
      confirmLabel="В корзину"
      onConfirm={(products) => {
        addToCart(products);
        router.push("/cart");
      }}
    />
  );
}
