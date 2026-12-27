import type { SupabaseClient } from "@supabase/supabase-js";
import type { LogEntry, LogRow } from "@/lib/assistant-log";
import { loadAllPages } from "@/lib/db";
import type { Database } from "@/types/database";

// Service-role client only: the table has no grants for anyone else.
export async function recordChat(supabase: SupabaseClient<Database>, entry: LogEntry) {
  const { error } = await supabase.from("assistant_log").insert(entry);
  if (error) console.error(`[assistant-log] insert failed: ${error.message}`);
}

export async function getChatsSince(supabase: SupabaseClient<Database>, since: Date): Promise<LogRow[]> {
  return loadAllPages("assistant-log", (from, to) =>
    supabase
      .from("assistant_log")
      .select("*")
      .gte("created_at", since.toISOString())
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to),
  );
}
