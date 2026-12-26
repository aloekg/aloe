"use server";

import { rateLimit } from "@/lib/rate-limit";
import type { MatchResult, PhotoResult } from "@/lib/shopping-list";
import { findByPhoto, matchList, readForm } from "@/lib/shopping-list-match";
import { createClient } from "@/lib/supabase-server";

const BUSY = "Слишком много запросов, попробуйте позже";

// Public, and every call is paid for: limited per address and, for the whole shop, per day.
async function withinLimits(bucket: string, perTenMinutes: number) {
  // Not under `next dev`: trying it out takes more photos than a customer ever would.
  if (process.env.NODE_ENV === "development") return true;
  const own = await rateLimit(bucket, { limit: perTenMinutes, windowSeconds: 600, failClosed: true });
  if (!own.allowed) return false;
  const all = await rateLimit("shopping-list-day", { limit: 300, windowSeconds: 86_400, key: "all", failClosed: true });
  return all.allowed;
}

export async function matchShoppingList(form: FormData): Promise<MatchResult> {
  const read = await readForm(form);
  if ("error" in read) return { ok: false, error: read.error };

  if (!(await withinLimits("shopping-list", 5))) return { ok: false, error: BUSY };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return matchList(supabase, read.input, user ? await boughtBy(supabase, user.id) : undefined);
}

export async function searchByPhoto(form: FormData): Promise<PhotoResult> {
  const read = await readForm(form);
  if ("error" in read) return { ok: false, error: read.error };
  if (!read.input.photo) return { ok: false, error: "Добавьте фото товара" };
  if (!(await withinLimits("photo-search", 10))) return { ok: false, error: BUSY };

  return findByPhoto(await createClient(), read.input.photo);
}

// What this customer ordered before wins when a line names no brand.
async function boughtBy(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data } = await supabase
    .from("orders")
    .select("items")
    .eq("user_id", userId)
    .neq("status", "cancelled")
    .order("created_at", { ascending: false })
    .limit(10);
  return new Set((data ?? []).flatMap((o) => (o.items as { id: number }[]).map((i) => i.id)));
}
