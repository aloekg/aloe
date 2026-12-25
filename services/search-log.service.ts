import type { SupabaseClient } from "@supabase/supabase-js";
import { loadAllPages } from "@/lib/db";
import type { SearchRow } from "@/lib/search-log";
import { resolveSearch } from "@/services/product.service";
import type { Database } from "@/types/database";

// Service-role client only: the table has no grants for anyone else.
export async function recordSearch(supabase: SupabaseClient<Database>, query: string) {
  // What the customer saw: the same match as searchProducts(), near matches included.
  // A failed count is not recorded: it would read as "found nothing".
  const args = await resolveSearch(supabase, query);
  const { count, error } = await supabase.rpc("search_products", args, { count: "exact" }).select("id").limit(1);
  if (error || count == null) {
    console.error(`[search-log] count failed: ${error?.message}`);
    return;
  }

  const { error: insertError } = await supabase.from("search_queries").insert({ query, results: count });
  if (insertError) console.error(`[search-log] insert failed: ${insertError.message}`);
}

export async function getSearchesSince(supabase: SupabaseClient<Database>, since: Date): Promise<SearchRow[]> {
  return loadAllPages("search-log", (from, to) =>
    supabase
      .from("search_queries")
      .select("query, results, created_at")
      .gte("created_at", since.toISOString())
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to),
  );
}
