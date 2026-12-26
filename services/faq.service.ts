import type { SupabaseClient } from "@supabase/supabase-js";
import { MAX_FAQ } from "@/lib/assistant";
import { soft } from "@/lib/db";
import type { Database } from "@/types/database";

export async function getFaq(db: SupabaseClient<Database>) {
  return soft("faq", await db.from("faq").select("id, question, answer, active").order("id"), []);
}

// Soft: without the answers the assistant still finds products.
export async function getActiveFaq(db: SupabaseClient<Database>) {
  const res = await db
    .from("faq")
    .select("question, answer")
    .eq("active", true)
    .neq("answer", "")
    .order("id")
    .limit(MAX_FAQ);
  return soft("faq-active", res, []);
}
