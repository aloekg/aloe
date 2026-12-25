import { isCustomOrderItem, MAX_QUANTITY, type OrderItemInput, type PricedProduct } from "@/lib/order-pricing";

export type RepeatLine = OrderItemInput & { previousPrice?: number };

export type RepeatDraft = {
  name: string;
  phone: string;
  address: string;
  previousComment: string;
  deliveryType: string | null;
  previousManualCost: number | null;
  items: RepeatLine[];
  unavailable: string[];
};

export type RepeatOrderInput = {
  name: string;
  phone: string;
  address: string;
  comment: string;
  items: OrderItemInput[];
  deliveryType: string;
  costOverride: number | null;
};

// `products` holds published rows only, so anything absent from it cannot be sold now.
export function buildRepeatLines(
  stored: readonly OrderItemInput[],
  products: readonly PricedProduct[],
): { items: RepeatLine[]; unavailable: string[] } {
  const byId = new Map(products.map((p) => [Number(p.id), p]));
  const items: RepeatLine[] = [];
  const unavailable: string[] = [];

  for (const line of stored) {
    const quantity = Math.min(MAX_QUANTITY, line.quantity);
    // Typed in by the admin: there is no catalogue row to reprice from.
    if (isCustomOrderItem(line)) {
      items.push({ ...line, quantity });
      continue;
    }

    const product = byId.get(line.id);
    const price = Number(product?.price ?? 0);
    if (!product || !(price > 0)) {
      unavailable.push(line.name);
      continue;
    }
    items.push({
      id: line.id,
      name: String(product.name),
      price,
      quantity,
      image_url: product.thumbnail_url || product.image_url || "",
      ...(line.price != null && line.price !== price && { previousPrice: line.price }),
    });
  }

  return { items, unavailable };
}

// The last nine digits, so "+996 555 …" and "0555 …" are one number.
export function isSamePhone(a: string | null, b: string | null): boolean {
  const tail = (value: string | null) => (value ?? "").replace(/\D/g, "").slice(-9);
  return tail(a).length === 9 && tail(a) === tail(b);
}
