import { requireAdmin } from "@/lib/auth";
import { summarizeSearches, type SearchSummary } from "@/lib/search-log";
import { getSearchesSince } from "@/services/search-log.service";

export const metadata = { title: "Поиск" };

const DAYS = 30;
const ROWS = 100;

export default async function AdminSearchPage() {
  const { db } = await requireAdmin();
  const since = new Date();
  since.setDate(since.getDate() - DAYS);

  const rows = await getSearchesSince(db, since);
  const summary = summarizeSearches(rows);

  return (
    <>
      <p className="text-sm text-gray-500 mb-4">
        За {DAYS} дней: {rows.length} поисков, разных запросов — {summary.length}
      </p>
      <div className="grid gap-6 md:grid-cols-2">
        <Queries title="Ничего не нашлось" rows={summary.filter((s) => s.results === 0)} />
        <Queries title="Часто ищут" rows={summary} showResults />
      </div>
    </>
  );
}

function Queries({ title, rows, showResults }: { title: string; rows: SearchSummary[]; showResults?: boolean }) {
  return (
    <section>
      <h2 className="font-semibold mb-2">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-500">Пока пусто</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-gray-500 border-b border-gray-300">
              <th className="py-1 font-medium">Запрос</th>
              <th className="py-1 pl-3 font-medium text-right">Искали</th>
              {showResults && <th className="py-1 pl-3 font-medium text-right">Найдено</th>}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, ROWS).map((row) => (
              <tr key={row.query} className="border-b border-gray-200">
                <td className="py-1.5 break-all">{row.query}</td>
                <td className="py-1.5 pl-3 text-right">{row.searches}</td>
                {showResults && <td className="py-1.5 pl-3 text-right">{row.results}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
