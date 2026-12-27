"use server";

import { after } from "next/server";
import { cleanTurns, MAX_SHOWN, type AssistantReply, type ChatTurn } from "@/lib/assistant";
import { answerChat } from "@/lib/assistant-ai";
import { logEntry, type ChatKind } from "@/lib/assistant-log";
import { rateLimit } from "@/lib/rate-limit";
import { NO_PRODUCTS_IN_LIST, type PhotoResult } from "@/lib/shopping-list";
import { boughtBy, findByPhoto, matchList, readForm } from "@/lib/shopping-list-match";
import { createAdminClient } from "@/lib/supabase-admin";
import { createClient } from "@/lib/supabase-server";
import { recordChat } from "@/services/assistant-log.service";

const FAILED = "Не получилось ответить, попробуйте еще раз";
const BUSY = "Слишком много вопросов, попробуйте позже";
const LIST_ANSWER = "Вот что подобрал по списку, проверьте:";

// Public, and every call is paid for: limited per address and, for the whole shop, per day.
async function withinLimits(bucket = "assistant", perTenMinutes = 20) {
  if (process.env.NODE_ENV === "development") return true;
  const own = await rateLimit(bucket, { limit: perTenMinutes, windowSeconds: 600, failClosed: true });
  if (!own.allowed) return false;
  const all = await rateLimit("assistant-day", { limit: 500, windowSeconds: 86_400, key: "all", failClosed: true });
  return all.allowed;
}

// Written after the reply has gone, so that the customer never waits for it.
function keep(chatId: unknown, question: string, reply: AssistantReply, kind?: ChatKind) {
  const entry = logEntry(chatId, question, reply);
  if (entry) after(() => recordChat(createAdminClient(), { ...entry, kind: kind ?? entry.kind }));
}

export async function askAssistant(conversation: unknown, chatId?: unknown): Promise<AssistantReply> {
  const turns = cleanTurns(conversation);
  if (!turns) return { ok: false, error: "Напишите вопрос" };
  if (!process.env.ANTHROPIC_API_KEY) return { ok: false, error: "Помощник пока не подключен" };
  if (!(await withinLimits())) return { ok: false, error: BUSY };

  const question = turns.at(-1)!.text;
  const reply = await answer(turns, question);
  keep(chatId, question, reply);
  return reply;
}

async function answer(turns: ChatTurn[], question: string): Promise<AssistantReply> {
  try {
    const supabase = await createClient();
    const { isList, ...reply } = await answerChat(supabase, turns);
    if (!isList) return reply;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    const bought = user ? await boughtBy(supabase, user.id) : undefined;
    const list = await matchList(supabase, { text: question }, bought);
    // The model's own words about a list only get in the way of what was found.
    return list.ok ? { ...reply, answer: LIST_ANSWER, products: [], lines: list.lines } : list;
  } catch (e) {
    console.error(e);
    return { ok: false, error: FAILED };
  }
}

/** A photo sent into the chat: of a shopping list, or else of a product to find. */
export async function sendAssistantPhoto(form: FormData): Promise<AssistantReply> {
  const read = await readForm(form);
  if ("error" in read) return { ok: false, error: read.error };
  const { photo } = read.input;
  if (!photo) return { ok: false, error: "Добавьте фото" };
  if (!(await withinLimits())) return { ok: false, error: BUSY };

  const reply = await answerPhoto(photo);
  // The photo itself is not kept.
  keep(form.get("chat"), "Фото", reply, "photo");
  return reply;
}

async function answerPhoto(photo: NonNullable<Parameters<typeof findByPhoto>[1]>): Promise<AssistantReply> {
  const supabase = await createClient();
  const list = await matchList(supabase, { text: "", photo });
  const reply = { ok: true, askManager: false } as const;
  if (list.ok) return { ...reply, answer: LIST_ANSWER, products: [], lines: list.lines };
  if (list.error !== NO_PRODUCTS_IN_LIST) return list;

  const found = await findByPhoto(supabase, photo);
  if (!found.ok) return found;
  const products = [...(found.exact ? [found.exact] : []), ...found.similar].slice(0, MAX_SHOWN);
  const answer = found.exact
    ? `На фото ${found.name}. Нашел его и похожие:`
    : products.length
      ? `На фото ${found.name}. Точно такого не определил, посмотрите похожие:`
      : `На фото ${found.name}. Такого товара не нашел.`;
  return { ...reply, answer, products, askManager: products.length === 0 };
}

/** The camera of the search field. */
export async function searchByPhoto(form: FormData): Promise<PhotoResult> {
  const read = await readForm(form);
  if ("error" in read) return { ok: false, error: read.error };
  if (!read.input.photo) return { ok: false, error: "Добавьте фото товара" };
  if (!(await withinLimits("photo-search", 10))) return { ok: false, error: BUSY };

  return findByPhoto(await createClient(), read.input.photo);
}
