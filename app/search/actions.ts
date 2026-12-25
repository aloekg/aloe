"use server";

import { rateLimit } from "@/lib/rate-limit";
import { normalizeSearchQuery } from "@/lib/search-log";
import { createAdminClient } from "@/lib/supabase-admin";
import { recordSearch } from "@/services/search-log.service";

// Public and anonymous: only the query is taken from the caller, the result count is read here.
export async function logSearch(value: string): Promise<void> {
  const query = normalizeSearchQuery(value);
  if (!query) return;

  const { allowed } = await rateLimit("search-log", { limit: 30, windowSeconds: 60 });
  if (!allowed) return;

  await recordSearch(createAdminClient(), query);
}
