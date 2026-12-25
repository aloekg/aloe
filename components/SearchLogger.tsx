"use client";

import { useEffect } from "react";
import { logSearch } from "@/app/search/actions";
import { normalizeSearchQuery, rememberSearch } from "@/lib/search-log";

// The phone's field navigates 300ms after a keystroke, so only a query left on screen counts as searched.
const SETTLE_MS = 2500;
const STORAGE_KEY = "search-log";

function isNewSearch(value: string): boolean {
  const query = normalizeSearchQuery(value);
  if (!query) return false;
  try {
    const next = rememberSearch(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}"), query, Date.now());
    if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next !== null;
  } catch {
    // Storage blocked or garbled: better to count twice than not at all.
    return true;
  }
}

export default function SearchLogger({ query }: { query: string }) {
  useEffect(() => {
    // Swallowed: a lost log line must never surface to the customer.
    const timer = setTimeout(() => {
      if (isNewSearch(query)) void logSearch(query).catch(() => {});
    }, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  return null;
}
