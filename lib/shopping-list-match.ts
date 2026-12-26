import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  applyChoices,
  applyPhotoChoice,
  MAX_CANDIDATES,
  MAX_LIST_CHARS,
  MAX_PHOTO_BYTES,
  MAX_PHOTO_CANDIDATES,
  NO_PRODUCTS_IN_LIST,
  photoQueries,
  type ListProduct,
  type MatchResult,
  type PhotoResult,
} from "@/lib/shopping-list";
import { chooseProducts, identifyProduct, matchProduct, readList, type ListInput } from "@/lib/shopping-list-ai";
import { searchCandidates } from "@/services/product.service";
import type { Database } from "@/types/database";

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export async function readForm(form: FormData): Promise<{ input: ListInput } | { error: string }> {
  const raw = form.get("text");
  const text = typeof raw === "string" ? raw.trim() : "";
  if (text.length > MAX_LIST_CHARS) return { error: `Список слишком длинный, не больше ${MAX_LIST_CHARS} знаков` };

  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) {
    return text ? { input: { text } } : { error: "Напишите список или добавьте фото" };
  }
  const mediaType = PHOTO_TYPES.find((t) => t === file.type);
  if (!mediaType || file.size > MAX_PHOTO_BYTES) return { error: "Не получилось прочитать фото, выберите другое" };
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  return { input: { text, photo: { data, mediaType } } };
}

/** The list into lines, each with the products of the catalogue that fit it. */
export async function matchList(
  supabase: SupabaseClient<Database>,
  input: ListInput,
  bought: ReadonlySet<number> = new Set(),
): Promise<MatchResult> {
  if (!process.env.ANTHROPIC_API_KEY) return { ok: false, error: "Разбор списка пока не подключен" };

  try {
    const lines = await readList(input);
    if (lines.length === 0) return { ok: false, error: NO_PRODUCTS_IN_LIST };

    const found = await Promise.all(lines.map((l) => searchCandidates(supabase, l.queries, MAX_CANDIDATES)));
    const choices = await chooseProducts(
      lines.map((l, i) => ({
        text: l.text,
        candidates: found[i].map(
          (p) =>
            `id ${p.id} | ${p.name} | ${p.price} сом | заказывали ${p.purchase_count}` +
            (bought.has(p.id) ? " | покупал" : ""),
        ),
      })),
    );

    const candidates: ListProduct[][] = found.map((list) =>
      list.map(({ id, name, price, image_url }) => ({ id, name, price, image_url })),
    );
    return { ok: true, lines: applyChoices(lines, candidates, choices) };
  } catch (e) {
    console.error("[shopping-list]", e);
    return { ok: false, error: "Не получилось разобрать список, попробуйте еще раз чуть позже" };
  }
}

/** A photographed product: the one itself where the shop sells it, and what could stand in for it. */
export async function findByPhoto(
  supabase: SupabaseClient<Database>,
  photo: NonNullable<ListInput["photo"]>,
): Promise<PhotoResult> {
  if (!process.env.ANTHROPIC_API_KEY) return { ok: false, error: "Поиск по фото пока не подключен" };

  try {
    const seen = await identifyProduct(photo);
    const queries = photoQueries(seen.brand, seen.queries);
    if (!seen.isProduct || queries.length === 0) return { ok: false, error: "Не видим товар на фото" };

    const name = seen.name.trim().slice(0, 200).replace(/ё/g, "е");
    const found = await searchCandidates(supabase, queries, MAX_PHOTO_CANDIDATES);
    const answer = found.length
      ? await matchProduct(
          name,
          found.map((p) => `id ${p.id} | ${p.name}`),
        )
      : { exact: null, similar: [] };
    const candidates = found.map(({ id, name, price, image_url }) => ({ id, name, price, image_url }));
    return { ok: true, name, ...applyPhotoChoice(candidates, answer.exact, answer.similar) };
  } catch (e) {
    console.error("[photo-search]", e);
    return { ok: false, error: "Не получилось распознать фото, попробуйте еще раз чуть позже" };
  }
}

// What this customer ordered before wins when a line names no brand.
export async function boughtBy(supabase: SupabaseClient<Database>, userId: string) {
  const { data } = await supabase
    .from("orders")
    .select("items")
    .eq("user_id", userId)
    .neq("status", "cancelled")
    .order("created_at", { ascending: false })
    .limit(10);
  return new Set((data ?? []).flatMap((o) => (o.items as { id: number }[]).map((i) => i.id)));
}
