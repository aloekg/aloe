import type { SupabaseClient } from "@supabase/supabase-js";
import { soft } from "@/lib/db";
import type { Database } from "@/types/database";

export const FEEDBACK_LIST_LIMIT = 200;

// Service-role client only: the table has no grants for anyone else.
export async function getSiteFeedback(db: SupabaseClient<Database>) {
  const res = await db
    .from("site_feedback")
    .select("id, rating, comment, created_at, order_id, orders(customer_name, customer_phone)", { count: "exact" })
    .order("id", { ascending: false })
    .limit(FEEDBACK_LIST_LIMIT);
  return { entries: soft("site-feedback", res, []), total: res.count ?? 0 };
}
