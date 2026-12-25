import { describe, expect, it } from "vitest";
import { normalizeSearchQuery, rememberSearch, REPEAT_WINDOW_MS, summarizeSearches } from "@/lib/search-log";

describe("normalizeSearchQuery", () => {
  it("folds case, е and spacing so one query is one line", () => {
    expect(normalizeSearchQuery("  Щетка   Зубная ")).toBe("щетка зубная");
  });

  it("drops what is too short, not text, or looks like contact details", () => {
    expect(normalizeSearchQuery("а")).toBeNull();
    expect(normalizeSearchQuery(42)).toBeNull();
    expect(normalizeSearchQuery("+996 555 12-34-56")).toBeNull();
    expect(normalizeSearchQuery("name@mail.kg")).toBeNull();
  });
});

describe("summarizeSearches", () => {
  it("counts per query, keeping the latest result count", () => {
    const row = (query: string, results: number, day: number) => ({ query, results, created_at: `2026-12-0${day}` });
    expect(summarizeSearches([row("мыло", 0, 1), row("порошок", 5, 2), row("мыло", 3, 3)])).toEqual([
      { query: "мыло", searches: 2, results: 3 },
      { query: "порошок", searches: 1, results: 5 },
    ]);
  });
});

describe("rememberSearch", () => {
  it("counts a query once within the window, and again after it", () => {
    const seen = rememberSearch({}, "мыло", 0)!;
    expect(rememberSearch(seen, "мыло", REPEAT_WINDOW_MS - 1)).toBeNull();
    expect(rememberSearch(seen, "мыло", REPEAT_WINDOW_MS)).toEqual({ мыло: REPEAT_WINDOW_MS });
  });
});
