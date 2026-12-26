// The rules of the shopping list that need neither a database nor a model.

export const MAX_LIST_CHARS = 3000;
export const NO_PRODUCTS_IN_LIST = "Не нашли в списке ни одного товара";
export const MAX_LIST_LINES = 40;
// The browser shrinks a photo before sending it, so anything larger did not come from our form.
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
export const PHOTO_MAX_SIDE = 1568;
export const MAX_QUERIES = 3;
export const MAX_CANDIDATES = 12;
// Wider for a photo: every product of the brand has to get in.
export const MAX_PHOTO_CANDIDATES = 30;
export const MAX_ALTERNATIVES = 5;
export const MAX_LINE_QUANTITY = 99;

export type ListLine = { text: string; quantity: number; queries: string[] };

export type ListProduct = {
  id: number;
  name: string;
  price: number;
  image_url: string;
};

export type MatchedLine = {
  text: string;
  quantity: number;
  // Best first; empty when the catalogue has nothing that fits.
  products: ListProduct[];
};

export type MatchResult = { ok: true; lines: MatchedLine[] } | { ok: false; error: string };

export type PhotoResult =
  | { ok: true; name: string; exact: ListProduct | null; similar: ListProduct[] }
  | { ok: false; error: string };

/** As applyChoices: only what the search found, and the exact one is not repeated among the similar. */
export function applyPhotoChoice(candidates: ListProduct[], exact: number | null, similar: number[]) {
  const found = (id: number) => candidates.find((p) => p.id === id);
  const match = (exact == null ? undefined : found(exact)) ?? null;
  const rest = [...new Set(similar)].filter((id) => id !== match?.id).flatMap((id) => found(id) ?? []);
  return { exact: match, similar: rest.slice(0, MAX_ALTERNATIVES) };
}

export type Choice = { line: number; best: number | null; alternatives: number[] };

/** The brand alone goes first: whatever words the model picked, its products are among the candidates. */
export function photoQueries(brand: string, queries: string[]): string[] {
  const all = [brand, ...queries.slice(0, MAX_QUERIES)].map((q) => q.trim().slice(0, 100)).filter(Boolean);
  return [...new Set(all)];
}

/** One from each list in turn, so that a broad query cannot push the others out. */
export function takeInTurns<T extends { id: number }>(lists: T[][], limit: number): T[] {
  const unique = new Map<number, T>();
  const longest = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < longest && unique.size < limit; i++) {
    for (const list of lists) {
      if (list[i] && unique.size < limit) unique.set(list[i].id, list[i]);
    }
  }
  return [...unique.values()];
}

export function clampQuantity(value: number): number {
  return Number.isFinite(value) ? Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.round(value))) : 1;
}

export function cleanLines(lines: ListLine[]): ListLine[] {
  return lines.slice(0, MAX_LIST_LINES).flatMap((l) => {
    const text = l.text.trim().slice(0, 200).replace(/ё/g, "е").replace(/Ё/g, "Е");
    const queries = [...new Set(l.queries.map((q) => q.trim().slice(0, 100)).filter(Boolean))].slice(0, MAX_QUERIES);
    return text && queries.length ? [{ text, quantity: clampQuantity(l.quantity), queries }] : [];
  });
}

/** Only an id found for that very line is accepted, whatever the model answered. */
export function applyChoices(lines: ListLine[], candidates: ListProduct[][], choices: Choice[]): MatchedLine[] {
  return lines.map((line, i) => {
    const choice = choices.find((c) => c.line === i);
    const ids = choice?.best == null ? [] : [choice.best, ...choice.alternatives];
    const products = [...new Set(ids)].flatMap((id) => candidates[i]?.find((p) => p.id === id) ?? []);
    return { text: line.text, quantity: line.quantity, products: products.slice(0, MAX_ALTERNATIVES + 1) };
  });
}
