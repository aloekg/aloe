import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import { POPULAR_LIMIT } from "@/lib/constants";
import { loadAllPages, strict } from "@/lib/db";
import type { SortValue } from "@/lib/page-params";
import { searchPhrase, searchTerms } from "@/lib/search-terms";
import { takeInTurns } from "@/lib/shopping-list";
import { cartName, parseVariantOptions, type Variant } from "@/lib/variants";
import type { ProductListItem, ProductListRow } from "@/types";
import { withBrandName } from "@/types";
import type { Database } from "@/types/database";

// Never "*": description/seo_text would bloat every grid payload and cache entry.
const LIST_COLUMNS =
  "id, name, price, old_price, image_url, thumbnail_url, category_id, label, brand_id, purchase_count, created_at, rating_sum, rating_count, variant_options, brands(name)";

// Must stay "exact": the homepage hides a carousel when total is 0, and an estimate can be 0.
const COUNT: { count: "exact" } = { count: "exact" };

function toList(
  label: string,
  { data, count, error }: { data: unknown; count: number | null; error: PostgrestError | null },
): { products: ProductListItem[]; total: number } {
  if (error) console.error(`[${label}] ${error.message}`);
  return { products: withBrandName((data ?? []) as ProductListRow[]), total: count ?? 0 };
}

// PostgREST rewrites * to %, so an unescaped "%" or "*" matches the whole catalogue.
export function escapeLike(value: string): string {
  return value.replace(/\*/g, "").replace(/[\\%_]/g, (c) => `\\${c}`);
}

// Digits only (max 15, or Postgres rejects the query): the result goes unescaped into a PostgREST .or().
export function parseProductId(q: string): string | null {
  const value = q.trim();
  return /^\d{1,15}$/.test(value) ? value : null;
}

function range(page: number, pageSize: number): [number, number] {
  const from = (page - 1) * pageSize;
  return [from, from + pageSize - 1];
}

const ADMIN_ALL_CAP = 5000;

export type AdminProductsSort = "id-desc" | "name-asc" | "price-asc" | "price-desc" | "purchase-count-desc";

export async function getProductsByLabel(supabase: SupabaseClient<Database>, label: "new" | "sale", limit = 10) {
  const res = await supabase
    .from("products")
    .select(LIST_COLUMNS, COUNT)
    .eq("published", true)
    .eq("label", label)
    .order("purchase_count", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);
  return toList("products-by-label", res);
}

export async function getPopularProducts(supabase: SupabaseClient<Database>, limit = 10) {
  const res = await supabase
    .from("products")
    .select(LIST_COLUMNS, COUNT)
    .eq("published", true)
    .gt("purchase_count", 0)
    .order("purchase_count", { ascending: false })
    .order("id")
    .limit(limit);
  // The total feeds «+N еще», which leads to /popular and its cap.
  const list = toList("popular-products", res);
  return { ...list, total: Math.min(list.total, POPULAR_LIMIT) };
}

export async function getPopularProductsPaginated(
  supabase: SupabaseClient<Database>,
  options: { page: number; pageSize?: number },
) {
  const { page, pageSize = 20 } = options;
  const [from, to] = range(page, pageSize);
  if (from >= POPULAR_LIMIT) return { products: [], total: POPULAR_LIMIT };

  const res = await supabase
    .from("products")
    .select(LIST_COLUMNS, COUNT)
    .eq("published", true)
    .gt("purchase_count", 0)
    .order("purchase_count", { ascending: false })
    .order("id")
    .range(from, Math.min(to, POPULAR_LIMIT - 1));
  const list = toList("popular-paginated", res);
  return { ...list, total: Math.min(list.total, POPULAR_LIMIT) };
}

export async function getHomePageCategoryProducts(
  supabase: SupabaseClient<Database>,
  groups: Array<{ topId: number; allIds: number[] }>,
  limitPerCategory = 10,
) {
  return Promise.all(
    groups.map(async ({ topId, allIds }) => {
      if (allIds.length === 0) return { topId, products: [], total: 0 };
      const res = await supabase
        .from("products")
        .select(LIST_COLUMNS, COUNT)
        .eq("published", true)
        .in("category_id", allIds)
        // Most products have no sales yet, so the newest fill the rest rather than the same first names.
        .order("purchase_count", { ascending: false })
        .order("id", { ascending: false })
        .limit(limitPerCategory);
      const { products, total } = toList("home-category-products", res);
      return { topId, products, total };
    }),
  );
}

export async function getProduct(supabase: SupabaseClient<Database>, id: number) {
  // maybeSingle, not single: single reports zero rows and duplicates with the same PGRST116 code.
  return supabase.from("products").select("*, brands(name, slug)").eq("id", id).eq("published", true).maybeSingle();
}

export async function getProductVariants(supabase: SupabaseClient<Database>, group: string): Promise<Variant[]> {
  const rows = strict(
    "product-variants",
    await supabase
      .from("products")
      .select("id, price, image_url, thumbnail_url, variant_options")
      .eq("variant_group", group)
      .eq("published", true)
      .order("id"),
  );
  return (rows ?? []).map(({ variant_options, ...v }) => ({ ...v, options: parseVariantOptions(variant_options) }));
}

export const RELATED_PRODUCTS_LIMIT = 4;

// Keep excludeId out of the cached key (one entry per product); fetches limit + 1 and the caller drops itself.
export async function getRelatedProducts(
  supabase: SupabaseClient<Database>,
  categoryId: number,
  limit = RELATED_PRODUCTS_LIMIT + 1,
) {
  const res = await supabase
    .from("products")
    .select(LIST_COLUMNS)
    .eq("published", true)
    .eq("category_id", categoryId)
    .order("id")
    .limit(limit);
  if (res.error) console.error(`[related-products] ${res.error.message}`);
  return withBrandName((res.data ?? []) as ProductListRow[]);
}

// Unbounded on purpose, paged through loadAllPages: a cap would silently hide products.
export async function getCategoryProducts(
  supabase: SupabaseClient<Database>,
  categoryIds: number[],
): Promise<Map<number, ProductListItem[]>> {
  const byCategory = new Map<number, ProductListItem[]>();
  if (categoryIds.length === 0) return byCategory;

  // No brand/sort/price arguments: each becomes an unstable_cache key. Filter the cached result instead.
  // Must throw on failure: an empty result would become a cached notFound().
  const data = await loadAllPages("category-products", (from, to) =>
    supabase
      .from("products")
      .select(LIST_COLUMNS)
      .eq("published", true)
      .in("category_id", categoryIds)
      .order("name")
      .order("id")
      .range(from, to),
  );

  for (const row of withBrandName(data as ProductListRow[])) {
    const bucket = byCategory.get(row.category_id);
    if (bucket) bucket.push(row);
    else byCategory.set(row.category_id, [row]);
  }
  return byCategory;
}

type SearchArgs = { terms: string[]; fuzzy: boolean; phrase: string };

// Exact stems first; a near match only when they find nothing at all. Decided before any filter,
// so narrowing by price cannot switch the meaning of the query.
export async function resolveSearch(supabase: SupabaseClient<Database>, query: string): Promise<SearchArgs> {
  const terms = searchTerms(query);
  const phrase = searchPhrase(query);
  if (terms.length === 0) return { terms, phrase, fuzzy: false };
  const { count, error } = await supabase.rpc("search_products", { terms }, { count: "exact" }).select("id").limit(1);
  if (error) console.error(`[search] ${error.message}`);
  return { terms, phrase, fuzzy: !error && count === 0 };
}

// Filters in SQL on purpose: uncached, and the page count comes from this COUNT.
export async function searchProducts(
  supabase: SupabaseClient<Database>,
  query: string,
  options: {
    brandIds?: number[];
    page: number;
    pageSize?: number;
    priceMin?: number | null;
    priceMax?: number | null;
    sort?: SortValue;
  },
) {
  const { brandIds = [], page, pageSize = 24, priceMin = null, priceMax = null, sort = "name" } = options;
  const from = (page - 1) * pageSize;
  const args = await resolveSearch(supabase, query);

  let q = supabase.rpc("search_products", args, COUNT).select(LIST_COLUMNS);

  if (brandIds.length > 0) q = q.in("brand_id", brandIds);
  if (priceMin != null) q = q.gte("price", priceMin);
  if (priceMax != null) q = q.lte("price", priceMax);

  // The default order is the function's own: name matches first. Otherwise id breaks ties between pages.
  if (sort === "price_asc" || sort === "price_desc")
    q = q.order("price", { ascending: sort === "price_asc" }).order("id");
  else if (sort === "popular") q = q.order("purchase_count", { ascending: false }).order("id");
  else if (sort === "newest") q = q.order("created_at", { ascending: false }).order("id");

  const res = await q.range(from, from + pageSize - 1);
  return toList("search", res);
}

const BRAND_FACET_MAX_PAGES = 5;

export async function getBrandIdsForSearch(supabase: SupabaseClient<Database>, query: string): Promise<number[]> {
  const pageSize = 1000;
  const ids = new Set<number>();
  const args = await resolveSearch(supabase, query);

  for (let page = 0; page < BRAND_FACET_MAX_PAGES; page++) {
    const from = page * pageSize;
    const { data, error } = await supabase
      .rpc("search_products", args)
      // id too: a function result can only be ordered by what is selected.
      .select("brand_id, id")
      .not("brand_id", "is", null)
      .order("brand_id")
      .order("id")
      .range(from, from + pageSize - 1);

    if (error) {
      console.error(`[brands-for-search] ${error.message}`);
      break;
    }
    for (const row of data ?? []) if (row.brand_id != null) ids.add(row.brand_id);
    if ((data?.length ?? 0) < pageSize) break;
  }

  return [...ids];
}

export async function getProductsByBrand(
  supabase: SupabaseClient<Database>,
  brandId: number,
  options: { page: number; pageSize?: number },
) {
  const { page, pageSize = 24 } = options;
  const res = await supabase
    .from("products")
    .select(LIST_COLUMNS, COUNT)
    .eq("published", true)
    .eq("brand_id", brandId)
    .order("name")
    .order("id")
    .range(...range(page, pageSize));
  return toList("products-by-brand", res);
}

export async function getProductsByLabelPaginated(
  supabase: SupabaseClient<Database>,
  label: string,
  options: { page: number; pageSize?: number },
) {
  const { page, pageSize = 20 } = options;
  const res = await supabase
    .from("products")
    .select(LIST_COLUMNS, COUNT)
    .eq("published", true)
    .eq("label", label)
    .order("name")
    .order("id")
    .range(...range(page, pageSize));
  return toList("label-paginated", res);
}

export async function searchProductsAutocomplete(supabase: SupabaseClient<Database>, query: string, limit = 6) {
  const terms = searchTerms(query);
  if (terms.length === 0) return [];
  const find = (fuzzy: boolean) =>
    supabase
      .rpc("search_products", { terms, fuzzy, phrase: searchPhrase(query) })
      .select("id, name, price, image_url, thumbnail_url, category_id, variant_options")
      .limit(limit);

  let { data, error } = await find(false);
  if (!error && data?.length === 0) ({ data, error } = await find(true));
  if (error) console.error(`[autocomplete] ${error.message}`);
  return data ?? [];
}

// Candidates for one line of a shopping list or one photographed product, shared out between the queries.
export async function searchCandidates(supabase: SupabaseClient<Database>, queries: string[], limit: number) {
  const found = await Promise.all(
    queries.map(async (query) => {
      const args = await resolveSearch(supabase, query);
      if (args.terms.length === 0) return [];
      const { data, error } = await supabase
        .rpc("search_products", args)
        .select("id, name, price, image_url, thumbnail_url, variant_options, purchase_count")
        .eq("published", true)
        .limit(limit);
      if (error) console.error(`[candidates] ${error.message}`);
      return data ?? [];
    }),
  );
  return takeInTurns(found, limit).map((p) => ({
    id: p.id,
    name: cartName(p.name, p.variant_options),
    price: p.price,
    image_url: p.thumbnail_url || p.image_url,
    purchase_count: p.purchase_count,
  }));
}

export async function getAdminProducts(
  supabase: SupabaseClient<Database>,
  options: {
    q?: string;
    label?: string;
    published?: string;
    categoryIds?: number[] | "none";
    brandId?: number | "none";
    sort?: AdminProductsSort;
    page?: number;
    pageSize?: number | "all";
  },
) {
  const {
    q = "",
    label = "",
    published = "",
    categoryIds,
    brandId,
    sort = "id-desc",
    page = 1,
    pageSize = 20,
  } = options;

  // select("*") on purpose: the edit drawer needs description/seo_text/published.
  let query = supabase.from("products").select("*", { count: "exact" });
  const idTerm = parseProductId(q);
  if (idTerm) query = query.or(`id.eq.${idTerm},name.ilike.%${idTerm}%`);
  else if (q) query = query.ilike("name", `%${escapeLike(q)}%`);
  if (categoryIds === "none") query = query.is("category_id", null);
  else if (categoryIds) query = query.in("category_id", categoryIds);
  if (brandId === "none") query = query.is("brand_id", null);
  else if (brandId) query = query.eq("brand_id", brandId);
  if (label === "none") query = query.is("label", null);
  else if (label) query = query.eq("label", label);
  if (published === "yes") query = query.eq("published", true);
  else if (published === "no") query = query.eq("published", false);
  if (sort === "name-asc") query = query.order("name");
  else if (sort === "price-asc") query = query.order("price", { ascending: true });
  else if (sort === "price-desc") query = query.order("price", { ascending: false });
  else if (sort === "purchase-count-desc") query = query.order("purchase_count", { ascending: false });
  else query = query.order("created_at", { ascending: false }).order("id", { ascending: false });

  query = pageSize === "all" ? query.range(0, ADMIN_ALL_CAP - 1) : query.range(...range(page, pageSize));

  const { data, count, error } = await query;
  if (error) console.error(`[admin-products] ${error.message}`);
  return { products: data ?? [], total: count ?? 0 };
}

// Paged past the 1000-row cap: the result decides whether a category/brand is safe to delete.
async function distinctIds(supabase: SupabaseClient<Database>, column: "category_id" | "brand_id"): Promise<number[]> {
  const pageSize = 1000;
  const ids = new Set<number>();
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("products")
      .select(column)
      .not(column, "is", null)
      .order("id")
      .range(from, from + pageSize - 1);
    if (error) {
      console.error(`[products] distinct ${column} failed:`, error.message);
      break;
    }
    if (!data || data.length === 0) break;
    for (const row of data) {
      const value = (row as Record<string, unknown>)[column];
      if (typeof value === "number") ids.add(value);
    }
    if (data.length < pageSize) break;
  }
  return [...ids];
}

export async function getProductCategoryIds(supabase: SupabaseClient<Database>) {
  return distinctIds(supabase, "category_id");
}

export async function getProductBrandIds(supabase: SupabaseClient<Database>) {
  return distinctIds(supabase, "brand_id");
}
