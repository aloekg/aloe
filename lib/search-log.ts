export type SearchRow = { query: string; results: number; created_at: string };

export type SearchSummary = { query: string; searches: number; results: number };

// Returns null for what must not be stored: too short to mean anything, or looking like contact details.
export function normalizeSearchQuery(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const query = value.toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim().slice(0, 100);
  if (query.length < 2) return null;
  if (query.includes("@") || query.replace(/\D/g, "").length >= 7) return null;
  return query;
}

export const REPEAT_WINDOW_MS = 30 * 60 * 1000;

// Reload, "back" from a product and a second tab all show the same results again: that is one search.
// Returns the map to keep, or null when this query was already counted. Expired entries are dropped.
export function rememberSearch(
  seen: Record<string, number>,
  query: string,
  now: number,
): Record<string, number> | null {
  const fresh = Object.fromEntries(Object.entries(seen).filter(([, at]) => now - at < REPEAT_WINDOW_MS));
  return query in fresh ? null : { ...fresh, [query]: now };
}

// One line per query, most searched first. `results` is what the latest search found, since the catalogue moves.
export function summarizeSearches(rows: readonly SearchRow[]): SearchSummary[] {
  const byQuery = new Map<string, SearchSummary & { latest: string }>();
  for (const row of rows) {
    const entry = byQuery.get(row.query);
    if (!entry) {
      byQuery.set(row.query, { query: row.query, searches: 1, results: row.results, latest: row.created_at });
      continue;
    }
    entry.searches += 1;
    if (row.created_at > entry.latest) {
      entry.latest = row.created_at;
      entry.results = row.results;
    }
  }
  return [...byQuery.values()]
    .sort((a, b) => b.searches - a.searches || a.query.localeCompare(b.query, "ru"))
    .map(({ query, searches, results }) => ({ query, searches, results }));
}
