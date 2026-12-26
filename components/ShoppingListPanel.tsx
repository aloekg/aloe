"use client";

import { useState } from "react";
import { matchShoppingList } from "@/app/shopping-list/actions";
import { useAddListToCart } from "@/hooks/useAddListToCart";
import ShoppingListMatcher from "./ShoppingListMatcher";

export default function ShoppingListPanel({ onDone }: { onDone: () => void }) {
  const addToCart = useAddListToCart();
  // A new key empties the form once its products are in the cart.
  const [round, setRound] = useState(0);

  return (
    <ShoppingListMatcher
      key={round}
      match={matchShoppingList}
      confirmLabel="В корзину"
      onConfirm={(products) => {
        addToCart(products);
        setRound((n) => n + 1);
        onDone();
      }}
    />
  );
}
