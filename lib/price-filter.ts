import { filterByAttributes, selectedCount, type AttributeSelection } from "@/lib/attribute-filters";
import { hasPriceRange, type PriceRange, type SortValue } from "@/lib/page-params";
import type { ProductListItem } from "@/types";

// Must stay pure and deterministic: server and client both run it, so any difference is a hydration mismatch.

type Priced = Pick<ProductListItem, "id" | "price">;

type Sortable = Priced & Pick<ProductListItem, "purchase_count" | "created_at" | "brand_id" | "variant_options">;

export function filterByPrice<T extends Priced>(products: readonly T[], range: PriceRange): readonly T[] {
  if (!hasPriceRange(range)) return products;
  return products.filter(
    (p) => (range.min == null || p.price >= range.min) && (range.max == null || p.price <= range.max),
  );
}

// An empty list means "any brand"; a product without a brand matches only that.
export function filterByBrand<T extends Pick<ProductListItem, "brand_id">>(
  products: readonly T[],
  brandIds: readonly number[],
): readonly T[] {
  if (brandIds.length === 0) return products;
  const wanted = new Set(brandIds);
  return products.filter((p) => p.brand_id != null && wanted.has(p.brand_id));
}

// `name` keeps the query's order: JS collation differs from Postgres for Cyrillic.
// Other orders break ties by id so the server and the client sort identically.
export function sortProducts<T extends Sortable>(products: readonly T[], sort: SortValue): readonly T[] {
  if (sort === "name") return products;

  const key: (p: T) => number =
    sort === "popular"
      ? (p) => -p.purchase_count
      : sort === "newest"
        ? (p) => -Date.parse(p.created_at)
        : sort === "price_desc"
          ? (p) => -p.price
          : (p) => p.price;

  return [...products].sort((a, b) => {
    const diff = key(a) - key(b);
    return diff === 0 || Number.isNaN(diff) ? a.id - b.id : diff;
  });
}

export function applyProductFilters<T extends Sortable>(
  products: readonly T[],
  range: PriceRange,
  sort: SortValue,
  brandIds: readonly number[] = [],
  attributes: AttributeSelection = {},
): readonly T[] {
  const matching = filterByAttributes(filterByBrand(products, brandIds), attributes);
  return sortProducts(filterByPrice(matching, range), sort);
}

export function priceBounds(products: readonly Priced[]): { min: number; max: number } | null {
  if (products.length === 0) return null;
  let min = Infinity;
  let max = -Infinity;
  for (const p of products) {
    if (p.price < min) min = p.price;
    if (p.price > max) max = p.price;
  }
  return { min: Math.floor(min), max: Math.ceil(max) };
}

export type FilterableSection<T> = {
  id: number;
  name: string;
  products: T[];
  groups?: { id: number; name: string; products: T[] }[];
};

// Sorts within each section, never across: flattening breaks the pills, section scroll and ?sub= links.
export function filterCategorySections<T extends Sortable, S extends FilterableSection<T>>(
  sections: readonly S[],
  range: PriceRange,
  sort: SortValue,
  brandIds: readonly number[] = [],
  attributes: AttributeSelection = {},
): S[] {
  const untouched = !hasPriceRange(range) && brandIds.length === 0 && selectedCount(attributes) === 0;
  if (untouched && sort === "name") return sections as S[];

  const result: S[] = [];
  for (const section of sections) {
    const products = applyProductFilters(section.products, range, sort, brandIds, attributes) as T[];
    const groups = section.groups
      ?.map((g) => ({ ...g, products: applyProductFilters(g.products, range, sort, brandIds, attributes) as T[] }))
      .filter((g) => g.products.length > 0);
    if (products.length === 0 && !groups?.length) continue;
    result.push({ ...section, products, groups } as S);
  }
  return result;
}
