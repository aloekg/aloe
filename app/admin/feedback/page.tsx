import { requireSuperAdmin } from "@/lib/auth";
import { MAX_RATING } from "@/lib/reviews";
import { getSiteFeedback } from "@/services/site-feedback.service";

export const metadata = { title: "О сайте" };

export default async function FeedbackPage() {
  const { db } = await requireSuperAdmin();
  const { entries, total } = await getSiteFeedback(db);

  if (total === 0) {
    return <p className="py-6 text-center text-sm text-gray-500">Пока никто не оценил сайт</p>;
  }

  const average = entries.reduce((sum, e) => sum + e.rating, 0) / entries.length;

  return (
    <>
      <p className="mb-4 text-sm text-gray-500">
        Средняя оценка {average.toFixed(1)} из {MAX_RATING} · оценок: {total}
        {total > entries.length && ` (средняя и список по последним ${entries.length})`}
      </p>
      <ul className="space-y-2">
        {entries.map((e) => (
          <li key={e.id} className="rounded-lg border border-gray-200 px-3 py-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-yellow-500" aria-label={`${e.rating} из ${MAX_RATING}`}>
                {"★".repeat(e.rating)}
                <span className="text-gray-300">{"★".repeat(MAX_RATING - e.rating)}</span>
              </span>
              <span className="text-xs text-gray-500">
                {new Date(e.created_at).toLocaleDateString("ru-RU", { timeZone: "Asia/Bishkek" })}
              </span>
            </div>
            {e.comment && <p className="mt-1 text-sm whitespace-pre-wrap">{e.comment}</p>}
            <p className="mt-1 text-xs text-gray-500">
              Заказ #{e.order_id} · {e.orders?.customer_name}, {e.orders?.customer_phone}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
