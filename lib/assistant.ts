// The rules of the shop assistant that need neither a database nor a model.
import {
  DELIVERY_OPTIONS,
  FREE_DELIVERY_THRESHOLD,
  MIN_ORDER_TOTAL,
  RETURN_WINDOW_DAYS,
  WHATSAPP_NUMBER,
} from "@/lib/constants";
import { MAX_LIST_CHARS, type ListProduct, type MatchedLine } from "@/lib/shopping-list";

export const MAX_MESSAGE_CHARS = 500;
const MAX_ANSWER_CHARS = 1500;
// How much of the conversation goes back to the model: every turn is paid for again.
export const MAX_TURNS = 12;
export const MAX_SHOWN = 6;
// The same numbers are CHECKed on the faq table.
export const FAQ_LIMITS = { question: 200, answer: 1000 } as const;
// All active answers go with every question, so their number is bounded.
export const MAX_FAQ = 60;

export type FaqInput = { id?: number; question: string; answer: string; active: boolean };

export function faqText(entries: { question: string; answer: string }[]): string {
  return entries.map((e) => `Вопрос: ${e.question}\nОтвет: ${e.answer}`).join("\n\n");
}

export type ChatTurn = { role: "user"; text: string } | { role: "assistant"; text: string; productIds: number[] };

export type AssistantReply =
  | { ok: true; answer: string; products: ListProduct[]; askManager: boolean; lines?: MatchedLine[] }
  | { ok: false; error: string };

/**
 * The conversation comes from the browser, so nothing in it is trusted: texts are cut, ids must be
 * positive integers, and it starts and ends with the customer. Null when there is no question.
 */
export function cleanTurns(input: unknown): ChatTurn[] | null {
  if (!Array.isArray(input)) return null;
  const recent = input.slice(-MAX_TURNS);
  const turns = recent.flatMap((t, i): ChatTurn[] => {
    const { role, text, productIds } = (t ?? {}) as Record<string, unknown>;
    if ((role !== "user" && role !== "assistant") || typeof text !== "string" || !text.trim()) return [];
    // Only the question being asked may be a whole shopping list.
    const limit = i === recent.length - 1 ? MAX_LIST_CHARS : MAX_MESSAGE_CHARS;
    if (role === "user") return [{ role, text: text.trim().slice(0, limit) }];
    const ids = Array.isArray(productIds) ? productIds.filter((id) => Number.isInteger(id) && id > 0) : [];
    return [{ role, text: text.trim().slice(0, MAX_ANSWER_CHARS), productIds: ids.slice(0, MAX_SHOWN) }];
  });
  while (turns[0]?.role === "assistant") turns.shift();
  return turns.at(-1)?.role === "user" ? turns : null;
}

/** Only products the assistant was actually given may become cards, so none can be invented. */
export function shownIds(chosen: number[], known: ReadonlySet<number>): number[] {
  return [...new Set(chosen)].filter((id) => known.has(id)).slice(0, MAX_SHOWN);
}

/** The shop writes «е» everywhere. */
export function withoutYo(text: string): string {
  return text.replaceAll("ё", "е").replaceAll("Ё", "Е");
}

/** What the assistant may say about ordering. The words follow components/DeliveryContent.tsx. */
export function shopFacts(): string {
  const zones = DELIVERY_OPTIONS.map((o) => {
    if (o.id === "regions") return "- Регионы: Ылдам Экспресс, стоимость считают в WhatsApp после заказа.";
    if (o.id === "urgent") return "- Срочно: курьер Яндекса, его оплачивает получатель.";
    const free = o.freeOverThreshold ? `, бесплатно при заказе от ${FREE_DELIVERY_THRESHOLD} сом` : "";
    return `- ${o.label}: ${o.cost} сом${free}.`;
  });
  return [
    `Минимальный заказ ${MIN_ORDER_TOTAL} сом.`,
    "Доставка:",
    ...zones,
    "Заказы на сайте принимаются круглосуточно, обрабатываются с 10:00 до 18:00, доставка по договоренности с 13:00 до 20:00, понедельник выходной.",
    "Оплата: наличными или электронным кошельком (мБанк, Оптима и др.) после подтверждения заказа в WhatsApp.",
    `Возврат: ${RETURN_WINDOW_DAYS} дней, если товар не использован и упаковка сохранена; обратную доставку оплачивает покупатель. Поврежденный или не тот товар заменят или вернут деньги.`,
    `WhatsApp магазина: ${WHATSAPP_NUMBER}.`,
  ].join("\n");
}
