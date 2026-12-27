"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, LoaderCircle, SendHorizontal } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { askAssistant, sendAssistantPhoto } from "@/app/assistant/actions";
import { useAddListToCart } from "@/hooks/useAddListToCart";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { MAX_SHOWN, type AssistantReply, type ChatTurn } from "@/lib/assistant";
import { WHATSAPP_LINK } from "@/lib/constants";
import { MAX_LIST_CHARS, type ListProduct, type MatchedLine } from "@/lib/shopping-list";
import { shrinkPhoto } from "@/lib/shrink-photo";
import AddToCart from "./AddToCart";
import Button from "./Button";
import Currency from "./Currency";
import { MatchedList } from "./ShoppingListMatcher";

type Answer = {
  role: "assistant";
  text: string;
  products: ListProduct[];
  askManager: boolean;
  // Found for a shopping list; gone once taken into the cart.
  lines?: MatchedLine[];
  // Their names, once in the cart.
  taken?: string;
};
type Message = { role: "user"; text: string } | Answer;

// What the model is told of a message: a list is named by what was found for it.
function toTurn(m: Message): ChatTurn {
  if (m.role === "user") return m;
  const products = m.lines ? m.lines.flatMap((l) => l.products.slice(0, 1)) : m.products;
  const text = m.taken ? `Сайт: покупатель нажал «В корзину», добавлены: ${m.taken}` : m.text;
  return { role: m.role, text, productIds: products.slice(0, MAX_SHOWN).map((p) => p.id) };
}

// The feature is new, so the chat opens by showing what to ask it.
const ABILITIES = [
  {
    title: "Подобрать товар",
    hint: "Расскажите, что нужно отмыть, постирать или купить.",
    examples: ["Чем отмыть жир на плите?", "Порошок для детских вещей до 500 сом"],
  },
  {
    title: "Сравнить",
    hint: "По цене, объему и назначению.",
    examples: ["Сравни порошки Ariel и Persil"],
  },
  {
    title: "Ответить про заказ",
    hint: "Доставка, оплата, возврат.",
    examples: ["Сколько стоит доставка?"],
  },
];

const SAMPLE_LIST = "fairy 2 шт\nтуалетная бумага\nпорошок автомат 3 кг";

function Card({ product, onNavigate }: { product: ListProduct; onNavigate: () => void }) {
  return (
    <div className="space-y-2 rounded-lg border border-gray-200 p-2">
      <Link href={`/product/${product.id}`} prefetch={false} scroll={false} onClick={onNavigate} className="flex gap-2">
        <Image src={product.image_url} alt="" width={56} height={56} className="size-14 object-contain" />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-sm">{product.name}</span>
          <span className="block text-sm font-bold">
            {product.price} <Currency />
          </span>
        </span>
      </Link>
      <AddToCart product={product} size="sm" />
    </div>
  );
}

export default function AssistantChat({ onNavigate }: { onNavigate: () => void }) {
  // Only tells the shop which messages belong together: it says nothing about who wrote them.
  const [chatId] = useState(() => crypto.randomUUID());
  // The conversation itself lives only here; the shop keeps a log of questions and answers.
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lastRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const addToCart = useAddListToCart();
  // On a touch keyboard Enter is the only way to the next line of a list.
  const touch = useMediaQuery("(pointer: coarse)");

  // The new message from its start: an answer with cards is taller than the panel.
  useEffect(() => {
    lastRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages, busy, error]);

  // Shows the question, waits for the reply to it, and returns false when there is none.
  async function ask(text: string, request: (next: Message[]) => Promise<AssistantReply>) {
    const next: Message[] = [...messages, { role: "user", text }];
    setMessages(next);
    setError("");
    setBusy(true);
    const reply = await request(next).catch((e) => {
      console.error("[assistant]", e);
      return { ok: false as const, error: "Нет связи, попробуйте еще раз" };
    });
    setBusy(false);
    if (!reply.ok) {
      setMessages(messages);
      setError(reply.error);
      return false;
    }
    const { answer, products, askManager, lines } = reply;
    setMessages([...next, { role: "assistant", text: answer, products, askManager, lines }]);
    return true;
  }

  async function send(question: string) {
    const text = question.trim();
    if (!text || busy) return;
    setDraft("");
    const answered = await ask(text, (next) => askAssistant(next.map(toTurn), chatId));
    // The question goes back into the field, ready to be sent again.
    if (!answered) setDraft(text);
  }

  async function sendPhoto(photo: File) {
    if (busy) return;
    await ask("Фото", async () => {
      const form = new FormData();
      form.set("photo", await shrinkPhoto(photo));
      form.set("chat", chatId);
      return sendAssistantPhoto(form);
    });
  }

  function take(index: number, products: Parameters<typeof addToCart>[0]) {
    addToCart(products);
    const taken = products.map((p) => p.name).join(", ");
    setMessages((prev) =>
      prev.map((m, i) =>
        i === index && m.role === "assistant"
          ? { ...m, text: `Добавлено в корзину: ${taken}`, taken, lines: undefined }
          : m,
      ),
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4" aria-live="polite">
        {messages.length === 0 && (
          <div className="space-y-4">
            <p className="text-sm">Здравствуйте! Я помощник магазина. Нажмите на пример или напишите своими словами.</p>
            {ABILITIES.map((ability) => (
              <section key={ability.title} className="space-y-2">
                <div>
                  <h3 className="text-sm font-semibold">{ability.title}</h3>
                  <p className="text-xs text-gray-500">{ability.hint}</p>
                </div>
                <div className="flex flex-col items-start gap-2">
                  {ability.examples.map((example) => (
                    <Button key={example} variant="secondary" size="sm" onClick={() => send(example)}>
                      {example}
                    </Button>
                  ))}
                </div>
              </section>
            ))}
            <section className="space-y-2">
              <div>
                <h3 className="text-sm font-semibold">Собрать корзину по списку</h3>
                <p className="text-xs text-gray-500">
                  Напишите список, каждый товар с новой строки, или сфотографируйте его. Можно прислать и фото самого
                  товара, поищу такой же.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {/* Into the field, not sent: the list is theirs to change. */}
                <Button variant="secondary" size="sm" onClick={() => setDraft(SAMPLE_LIST)}>
                  Пример списка
                </Button>
                <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                  Прислать фото
                </Button>
              </div>
            </section>
          </div>
        )}
        <p className="text-xs text-gray-500">
          Отвечает ИИ и может ошибаться, не пишите имя и телефон: вопросы сохраняются, чтобы помощник стал лучше.
          Наличие и ваш заказ уточняет менеджер в WhatsApp.
        </p>
        {messages.map((m, i) => (
          <div key={i} ref={i === messages.length - 1 && !busy ? lastRef : undefined} className="scroll-mt-4 space-y-2">
            {m.text && (
              <p
                className={
                  m.role === "user"
                    ? "ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-green-700 px-3 py-2 text-sm whitespace-pre-wrap text-white"
                    : "w-fit max-w-[90%] rounded-2xl rounded-bl-sm bg-gray-100 px-3 py-2 text-sm whitespace-pre-wrap"
                }
              >
                {m.text}
              </p>
            )}
            {m.role === "assistant" && (
              <>
                {m.products.map((p) => (
                  <Card key={p.id} product={p} onNavigate={onNavigate} />
                ))}
                {m.lines && (
                  <MatchedList lines={m.lines} confirmLabel="В корзину" onConfirm={(products) => take(i, products)} />
                )}
                {m.askManager && (
                  <a
                    href={`${WHATSAPP_LINK}?text=${encodeURIComponent(messages[i - 1]?.text ?? "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block rounded-lg border border-green-700 px-3 py-2 text-sm font-medium text-green-700"
                  >
                    Написать в WhatsApp
                  </a>
                )}
              </>
            )}
          </div>
        ))}
        {busy && (
          <div ref={lastRef} className="flex items-center gap-2 text-sm text-gray-500">
            <LoaderCircle className="size-4 animate-spin" aria-hidden /> Подбираю…
          </div>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
      <form
        className="flex items-end gap-2 border-t border-gray-100 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          void send(draft);
        }}
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const photo = e.target.files?.[0];
            e.target.value = "";
            if (photo) void sendPhoto(photo);
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          aria-label="Фото списка покупок или товара"
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 disabled:cursor-default"
        >
          <Camera className="size-5" aria-hidden />
        </button>
        {/* 16px: a smaller field makes iOS zoom the page in. */}
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.shiftKey || touch || e.nativeEvent.isComposing) return;
            e.preventDefault();
            void send(draft);
          }}
          rows={Math.min(5, draft.split("\n").length)}
          maxLength={MAX_LIST_CHARS}
          aria-label="Вопрос или список покупок"
          placeholder="Вопрос или список…"
          className="min-h-11 min-w-0 flex-1 resize-none rounded-3xl border border-gray-300 px-4 py-2.5 text-base focus:border-green-700 focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !draft.trim()}
          aria-label="Отправить"
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-green-700 text-white transition-colors hover:bg-green-800 disabled:cursor-default disabled:bg-gray-200 disabled:text-gray-400"
        >
          <SendHorizontal className="size-5" aria-hidden />
        </button>
      </form>
    </div>
  );
}
