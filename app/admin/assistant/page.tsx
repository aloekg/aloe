import Link from "next/link";
import { countMissing, groupChats, type LogRow } from "@/lib/assistant-log";
import { requireSuperAdmin } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { getChatsSince } from "@/services/assistant-log.service";

export const metadata = { title: "Чат ИИ" };

const DAYS = 30;
const CHATS = 100;
const MISSING = 30;

const FILTERS: { id: string; label: string; match: (row: LogRow) => boolean }[] = [
  { id: "all", label: "Все", match: () => true },
  { id: "manager", label: "Нужен менеджер", match: (r) => r.ask_manager },
  { id: "empty", label: "Без товаров", match: (r) => !r.failed && r.products.length === 0 },
  { id: "errors", label: "Ошибки", match: (r) => r.failed },
];

const when = (iso: string) =>
  new Date(iso).toLocaleString("ru-RU", {
    timeZone: "Asia/Bishkek",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });

export default async function AssistantLogPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { db } = await requireSuperAdmin();
  const { show } = await searchParams;
  const filter = FILTERS.find((f) => f.id === show) ?? FILTERS[0];
  const since = new Date();
  since.setDate(since.getDate() - DAYS);

  const rows = await getChatsSince(db, since);
  const chats = groupChats(rows);
  const missing = countMissing(rows);
  // A conversation is shown whole: the message alone says little.
  const shown = chats.filter((chat) => chat.some(filter.match));

  return (
    <>
      <p className="mb-3 text-sm text-gray-500">
        За {DAYS} дней: сообщений {rows.length}, разговоров {chats.length}
      </p>

      {missing.length > 0 && (
        <details className="mb-4 rounded-lg border border-gray-200 px-3 py-2">
          <summary className="cursor-pointer text-sm font-semibold">Не нашлось из списков: {missing.length}</summary>
          <ul className="mt-2 space-y-1 text-sm">
            {missing.slice(0, MISSING).map((m) => (
              <li key={m.text} className="flex justify-between gap-3 border-b border-gray-100 py-1">
                <span className="break-all">{m.text}</span>
                <span className="text-gray-500">{m.times}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.id}
            href={f.id === "all" ? "/admin/assistant" : `/admin/assistant?show=${f.id}`}
            prefetch={false}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm",
              f.id === filter.id ? "border-green-700 bg-green-700 text-white" : "border-gray-300 text-gray-600",
            )}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500">Пока пусто</p>
      ) : (
        <ul className="max-w-3xl space-y-3">
          {shown.slice(0, CHATS).map((chat) => (
            <li key={chat[0].chat_id} className="rounded-lg border border-gray-200 p-3">
              <p className="mb-2 text-xs text-gray-500">{when(chat[0].created_at)}</p>
              <ul className="space-y-3">
                {chat.map((m) => (
                  <Message key={m.id} row={m} />
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      {shown.length > CHATS && (
        <p className="mt-3 text-sm text-gray-500">
          Показаны последние {CHATS} из {shown.length}
        </p>
      )}
    </>
  );
}

function Message({ row }: { row: LogRow }) {
  return (
    <li className="space-y-1 text-sm">
      <p className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-sm bg-green-700 px-3 py-2 break-words whitespace-pre-wrap text-white">
        {row.question}
      </p>
      <p
        className={cn(
          "w-fit max-w-[90%] rounded-2xl rounded-bl-sm px-3 py-2 break-words whitespace-pre-wrap",
          row.failed ? "bg-red-50 text-red-700" : "bg-gray-100",
        )}
      >
        {row.answer}
      </p>
      {row.products.length > 0 && <p className="text-xs text-gray-500">Показал: {row.products.join(", ")}</p>}
      {row.missing.length > 0 && <p className="text-xs text-amber-700">Не нашел: {row.missing.join(", ")}</p>}
      {row.ask_manager && <p className="text-xs text-amber-700">Предложил написать в WhatsApp</p>}
    </li>
  );
}
