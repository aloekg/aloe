"use client";

import { useCallback, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { ListPlus, Minus, PencilLine, Plus, Search, Trash2 } from "lucide-react";
import Button from "@/components/Button";
import Currency from "@/components/Currency";
import ShoppingListMatcher, { type PickedProduct } from "@/components/ShoppingListMatcher";
import { useOutsideClick } from "@/hooks/useOutsideClick";
import { MIN_QUERY, useProductAutocomplete } from "@/hooks/useProductAutocomplete";
import {
  isCustomOrderItem,
  MAX_ITEM_NAME,
  MAX_QUANTITY,
  money,
  nextCustomItemId,
  parsePriceInput,
  parseQuantityInput,
  type OrderItemInput,
} from "@/lib/order-pricing";
import { cartName } from "@/lib/variants";
import { matchShoppingListForOrder } from "./actions";

// Price and quantity are held as raw strings: mid-typing states like "12." or "" are NaN as numbers.
export type Draft = {
  id: number;
  name: string;
  price: string;
  quantity: string;
  image_url: string | null;
  // Set on a repeated order, where the previous price and the catalogue's differ.
  previousPrice?: number;
  currentPrice?: number;
};

export const toDraft = (item: {
  id: number;
  name: string;
  price: number | null;
  image_url: string | null;
  quantity: number;
  currentPrice?: number;
}): Draft => ({
  id: item.id,
  name: item.name,
  price: String(item.price ?? ""),
  quantity: String(item.quantity),
  image_url: item.image_url,
  ...(item.currentPrice != null && { previousPrice: item.price ?? undefined, currentPrice: item.currentPrice }),
});

export function draftsTotal(items: Draft[]): number {
  return money(
    items.reduce((sum, i) => sum + (parsePriceInput(i.price) ?? 0) * (parseQuantityInput(i.quantity) ?? 0), 0),
  );
}

export function parseDrafts(items: Draft[]): { ok: true; items: OrderItemInput[] } | { ok: false; error: string } {
  if (items.length === 0) return { ok: false, error: "В заказе должен остаться хотя бы один товар" };
  const payload: OrderItemInput[] = [];
  for (const item of items) {
    const label = item.name.trim();
    if (!label) return { ok: false, error: "Укажите название у каждой позиции" };
    const price = parsePriceInput(item.price);
    if (price == null) return { ok: false, error: `Укажите цену числом для «${label}», например 1250` };
    const quantity = parseQuantityInput(item.quantity);
    if (quantity == null) {
      return { ok: false, error: `Укажите количество для «${label}» — целое число от 1 до ${MAX_QUANTITY}` };
    }
    payload.push({ id: item.id, name: item.name, price, quantity, image_url: item.image_url });
  }
  return { ok: true, items: payload };
}

const inputClass =
  "border border-gray-500 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-green-700";

// Every match, scrolled: variants of one product differ by volume or scent, and the one asked for is often
// not in the first few. 1000 is PostgREST's own ceiling on a response.
const SUGGESTIONS_LIMIT = 1000;

type Props = { items: Draft[]; onChange: Dispatch<SetStateAction<Draft[]>> };

export default function OrderLinesFields({ items, onChange }: Props) {
  const [query, setQuery] = useState("");
  const [dismissedFor, setDismissedFor] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [listOpen, setListOpen] = useState(false);
  // Kept after the panel closes: the admin still has to find these by hand.
  const [missing, setMissing] = useState<string[]>([]);

  const { results: suggestions } = useProductAutocomplete(query, SUGGESTIONS_LIMIT);
  const results = useMemo(
    () => suggestions.map((p) => toDraft({ ...p, name: cartName(p.name, p.variant_options), quantity: 1 })),
    [suggestions],
  );

  const close = useCallback(() => setDismissedFor(query), [query]);
  useOutsideClick(boxRef, close);

  const open = query.length >= MIN_QUERY && dismissedFor !== query;

  function addProduct(product: Draft) {
    onChange((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (!existing) return [...prev, product];
      const quantity = Math.min(MAX_QUANTITY, (parseQuantityInput(existing.quantity) ?? 0) + 1);
      return prev.map((i) => (i.id === product.id ? { ...i, quantity: String(quantity) } : i));
    });
    setQuery("");
  }

  function addFromList(products: PickedProduct[], notFound: string[]) {
    onChange((prev) =>
      products.reduce((next, p) => {
        const existing = next.find((i) => i.id === p.id);
        if (!existing) return [...next, toDraft(p)];
        const quantity = Math.min(MAX_QUANTITY, (parseQuantityInput(existing.quantity) ?? 0) + p.quantity);
        return next.map((i) => (i.id === p.id ? { ...i, quantity: String(quantity) } : i));
      }, prev),
    );
    setMissing(notFound);
    setListOpen(false);
  }

  function addCustom() {
    const id = nextCustomItemId(items);
    onChange((prev) => [...prev, { id, name: "", price: "", quantity: "1", image_url: null }]);
    setFocusId(id);
  }

  function setField(id: number, patch: Partial<Draft>) {
    onChange((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }

  function stepQuantity(item: Draft, by: number) {
    const quantity = (parseQuantityInput(item.quantity) ?? 1) + by;
    if (quantity < 1 || quantity > MAX_QUANTITY) return;
    setField(item.id, { quantity: String(quantity) });
  }

  function removeItem(id: number) {
    onChange((prev) => prev.filter((i) => i.id !== id));
  }

  return (
    <>
      <div className="space-y-2">
        {items.map((item) => {
          const price = parsePriceInput(item.price);
          const quantity = parseQuantityInput(item.quantity);
          const custom = isCustomOrderItem(item);
          return (
            <div key={item.id} className="rounded-lg border border-gray-200 p-2 space-y-2">
              {custom && <p className="text-xs text-amber-700">Свой товар — не из каталога</p>}
              {item.currentPrice != null && price !== item.currentPrice && (
                <p className="text-xs text-amber-700">
                  В каталоге сейчас {item.currentPrice} <Currency />
                </p>
              )}
              {item.currentPrice != null && price === item.currentPrice && (
                <p className="text-xs text-amber-700">
                  Цена обновлена, было {item.previousPrice} <Currency />
                </p>
              )}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={item.name}
                  maxLength={MAX_ITEM_NAME}
                  onChange={(e) => setField(item.id, { name: e.target.value })}
                  placeholder="Название товара"
                  aria-label="Название товара"
                  autoFocus={item.id === focusId}
                  className={`min-w-0 flex-1 ${inputClass}`}
                />
                <Button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  aria-label="Удалить позицию"
                  className="shrink-0 text-red-400 hover:text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <div className="flex items-center gap-1 border border-gray-300 rounded shrink-0">
                  <Button
                    type="button"
                    onClick={() => stepQuantity(item, -1)}
                    aria-label="Меньше"
                    className="px-1.5 py-1 text-gray-500 hover:text-gray-800"
                  >
                    <Minus className="w-3 h-3" />
                  </Button>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={item.quantity}
                    onChange={(e) => setField(item.id, { quantity: e.target.value.replace(/\D/g, "") })}
                    aria-label="Количество"
                    className={`w-10 text-center text-sm focus:outline-none ${quantity == null ? "text-red-600" : ""}`}
                  />
                  <Button
                    type="button"
                    onClick={() => stepQuantity(item, 1)}
                    aria-label="Больше"
                    className="px-1.5 py-1 text-gray-500 hover:text-gray-800"
                  >
                    <Plus className="w-3 h-3" />
                  </Button>
                </div>
                <span className="text-gray-500">×</span>
                {/* Not type="number": it rejects the ru-RU comma and can return "" for "12.". */}
                <input
                  type="text"
                  inputMode="decimal"
                  value={item.price}
                  onChange={(e) => setField(item.id, { price: e.target.value })}
                  aria-label="Цена"
                  className={`w-24 text-right ${inputClass} ${price == null ? "border-red-300" : ""}`}
                />
                <Currency />
                <span className="ml-auto shrink-0 text-gray-500">
                  {price == null || quantity == null ? (
                    "—"
                  ) : (
                    <>
                      {money(price * quantity)} <Currency />
                    </>
                  )}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-2">
        <div ref={boxRef} className="relative min-w-0 flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setDismissedFor(null)}
            placeholder="Добавить товар..."
            className="w-full border border-gray-500 rounded-lg pl-8 pr-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-700"
          />
          {open && results.length > 0 && (
            <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-sm max-h-72 overflow-y-auto overscroll-contain">
              <p className="sticky top-0 bg-white border-b border-gray-200 px-3 py-1 text-xs text-gray-500">
                Найдено: {results.length}
              </p>
              {results.map((p) => (
                <Button
                  key={p.id}
                  type="button"
                  onClick={() => addProduct(p)}
                  className="w-full flex justify-between items-center px-3 py-2 text-sm text-left hover:bg-gray-50"
                >
                  <span className="line-clamp-2">{p.name}</span>
                  <span className="text-gray-500 shrink-0 ml-2">
                    {p.price} <Currency />
                  </span>
                </Button>
              ))}
            </div>
          )}
        </div>
        <Button
          type="button"
          onClick={addCustom}
          className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
        >
          <PencilLine className="w-3.5 h-3.5" /> Свой товар
        </Button>
      </div>

      <Button
        type="button"
        variant="ghost"
        onClick={() => setListOpen(!listOpen)}
        aria-expanded={listOpen}
        className="inline-flex items-center gap-1"
      >
        <ListPlus className="w-4 h-4" /> {listOpen ? "Скрыть список" : "Вставить список"}
      </Button>
      {listOpen && (
        <div className="rounded-lg border border-gray-200 p-2">
          <ShoppingListMatcher
            match={matchShoppingListForOrder}
            onConfirm={addFromList}
            confirmLabel="Добавить в заказ"
          />
        </div>
      )}
      {missing.length > 0 && <p className="text-sm text-amber-700">Не нашли в каталоге: {missing.join("; ")}</p>}
    </>
  );
}
