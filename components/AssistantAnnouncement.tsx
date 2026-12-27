"use client";

import { useEffect, useState } from "react";
import { Camera, ListChecks, Search, Sparkles } from "lucide-react";
import Button from "./Button";
import Sheet from "./Sheet";

// Once per device, and only while the assistant is still news.
const KEY = "assistant-announced";
const UNTIL = Date.parse("2027-02-01T00:00:00+06:00");
// Not the first thing a visitor sees: the page they came for loads and shows first.
const DELAY_MS = 4000;

const ABILITIES = [
  { icon: Search, text: "Подберет и сравнит товары" },
  { icon: ListChecks, text: "Соберет корзину по вашему списку покупок" },
  { icon: Camera, text: "Найдет товар по фото" },
];

/** Marks the news as known: shown once, or the assistant was opened without it. */
export function forgetAnnouncement() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    // Storage switched off: nothing to remember it in.
  }
}

function due() {
  try {
    return Date.now() < UNTIL && !localStorage.getItem(KEY);
  } catch {
    // Without storage it would come back on every page.
    return false;
  }
}

export default function AssistantAnnouncement({ allowed, onTry }: { allowed: boolean; onTry: () => void }) {
  const [shown, setShown] = useState(false);
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (!allowed) return;
    const timer = window.setTimeout(() => {
      // Never over another window: it waits for the next page.
      if (!due() || document.querySelector('[role="dialog"]')) return;
      forgetAnnouncement();
      setShown(true);
    }, DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [allowed]);

  if (!shown) return null;

  return (
    <Sheet
      heading="Новое: помощник с ИИ"
      width="md:max-w-sm"
      requestClose={tried}
      onClose={() => {
        setShown(false);
        if (tried) onTry();
      }}
    >
      <div className="px-4 pb-4">
        <ul className="space-y-3 py-2">
          {ABILITIES.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-sm">
              <Icon className="size-5 shrink-0 text-green-700" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-gray-500">
          Он всегда здесь: кнопка <Sparkles className="size-4 shrink-0 text-green-700" aria-hidden /> внизу справа.
        </p>
        <Button variant="primary" size="lg" className="mt-4 w-full" onClick={() => setTried(true)}>
          Попробовать
        </Button>
      </div>
    </Sheet>
  );
}
