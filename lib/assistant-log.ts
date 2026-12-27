// What is kept of a conversation with the assistant, and how it is read. No database here.
import type { AssistantReply } from "@/lib/assistant";
import { WHATSAPP_NUMBER } from "@/lib/constants";

export type ChatKind = "question" | "list" | "photo";

export type LogRow = {
  id: number;
  chat_id: string;
  kind: string;
  question: string;
  answer: string;
  products: string[];
  missing: string[];
  ask_manager: boolean;
  failed: boolean;
  created_at: string;
};

export type LogEntry = Omit<LogRow, "id" | "created_at">;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
// Seven digits or more, spaced the way phones are written. A new line ends a number, so that the
// quantities of a shopping list are not read as one.
const PHONE = /\+?\d(?:[ ()-]{0,2}\d){6,}/g;
// The shop's own number is in many answers. Compared by the last nine digits, however it is written.
const SHOP = WHATSAPP_NUMBER.replace(/\D/g, "").slice(-9);

/** Customers are asked not to write contacts, and some do anyway. */
export function maskContacts(text: string): string {
  return text
    .replace(EMAIL, "[почта]")
    .replace(PHONE, (found) => (found.replace(/\D/g, "").endsWith(SHOP) ? found : "[номер]"));
}

/** Null when the id did not come from our chat: nothing is recorded then. */
export function logEntry(chatId: unknown, question: string, reply: AssistantReply): LogEntry | null {
  if (typeof chatId !== "string" || !UUID.test(chatId)) return null;
  const lines = reply.ok ? reply.lines : undefined;
  const products = !reply.ok ? [] : (lines?.flatMap((l) => l.products.slice(0, 1)) ?? reply.products);
  return {
    chat_id: chatId,
    kind: lines ? "list" : "question",
    question: maskContacts(question).slice(0, 3000),
    answer: maskContacts(reply.ok ? reply.answer : reply.error).slice(0, 1500),
    products: products.map((p) => p.name),
    missing: lines?.filter((l) => l.products.length === 0).map((l) => maskContacts(l.text)) ?? [],
    ask_manager: reply.ok && reply.askManager,
    failed: !reply.ok,
  };
}

/** Messages newest first in, conversations out: the latest one first, each read from its start. */
export function groupChats<T extends { chat_id: string }>(rows: readonly T[]): T[][] {
  const chats = new Map<string, T[]>();
  for (const row of rows) {
    const chat = chats.get(row.chat_id);
    if (chat) chat.unshift(row);
    else chats.set(row.chat_id, [row]);
  }
  return [...chats.values()];
}

/** What the lists asked for and the shop did not have, the most wanted first. */
export function countMissing(rows: readonly { missing: string[] }[]): { text: string; times: number }[] {
  const times = new Map<string, number>();
  for (const line of rows.flatMap((r) => r.missing)) {
    const text = line.toLowerCase().trim();
    times.set(text, (times.get(text) ?? 0) + 1);
  }
  return [...times]
    .map(([text, count]) => ({ text, times: count }))
    .sort((a, b) => b.times - a.times || a.text.localeCompare(b.text, "ru"));
}
