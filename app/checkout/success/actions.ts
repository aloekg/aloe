"use server";

import { rateLimit } from "@/lib/rate-limit";
import { parseFeedback } from "@/lib/site-feedback";
import { createAdminClient } from "@/lib/supabase-admin";
import { getOrderByReviewToken } from "@/services/review.service";

export async function sendSiteFeedback(token: string, rating: number, comment?: string): Promise<{ ok: boolean }> {
  const feedback = parseFeedback(rating, comment);
  if (!feedback) return { ok: false };

  const { allowed } = await rateLimit("site-feedback", { limit: 20, windowSeconds: 600 });
  if (!allowed) return { ok: false };

  const admin = createAdminClient();
  const order = await getOrderByReviewToken(admin, token);
  if (!order) return { ok: false };

  const { error } = await admin
    .from("site_feedback")
    .upsert({ order_id: order.id, ...feedback }, { onConflict: "order_id" });
  if (error) console.error("[site-feedback] save failed:", error.message);
  return { ok: !error };
}
