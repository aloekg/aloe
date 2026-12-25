import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DELIVERY_OPTIONS } from "@/lib/constants";
import { generateInvoicePdf } from "@/lib/invoice";
import { sendNewOrderEmail } from "@/lib/mailer";
import { itemsTotalOf, money, normalizeOrderItems, type OrderItemInput } from "@/lib/order-pricing";
import { getOrderForNotification, markOrderNotified } from "@/services/order.service";
import type { Database } from "@/types/database";

// Mails the admin an order as it is stored now, and marks it notified once the send is confirmed.
export async function sendOrderNotification(
  db: SupabaseClient<Database>,
  orderId: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data: order, error } = await getOrderForNotification(db, orderId);
  if (error) return { ok: false, error: error.message };
  if (!order) return { ok: false, error: "Заказ не найден" };

  const items = normalizeOrderItems((order.items ?? []) as OrderItemInput[]);
  const itemsTotal = itemsTotalOf(items);
  const deliveryCost = order.delivery_cost ?? 0;
  const deliveryLabel = DELIVERY_OPTIONS.find((o) => o.id === order.delivery_type)?.label ?? order.delivery_type ?? "—";

  const payload = {
    orderId: String(order.id),
    name: order.customer_name ?? "",
    phone: order.customer_phone ?? "",
    address: order.customer_address ?? "",
    comment: order.comment ?? "",
    items,
    itemsTotal,
    deliveryLabel,
    deliveryCost,
    total: order.total ?? money(itemsTotal + deliveryCost),
  };

  try {
    const pdf = await generateInvoicePdf({
      ...payload,
      createdAt: order.created_at ? new Date(order.created_at) : new Date(),
    });
    const result = await sendNewOrderEmail(payload, pdf);
    if (!result.sent) return { ok: false, error: result.reason ?? "Не удалось отправить" };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Не удалось отправить" };
  }

  await markOrderNotified(db, orderId);
  return { ok: true };
}
