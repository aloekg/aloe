"use client";

import { useEffect, useRef, useState } from "react";
import { ListChecks, X } from "lucide-react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import Button from "./Button";

// On every page, and opened by few: its code is loaded on the first press.
const ShoppingListPanel = dynamic(() => import("./ShoppingListPanel"), {
  loading: () => <p className="py-8 text-center text-sm text-gray-500">Загрузка…</p>,
});

// Where it would sit on top of what the visitor came to do.
const HIDDEN = ["/shopping-list", "/cart", "/checkout", "/admin", "/auth"];

/** The desktop's shopping list widget; the phone has a page, reached from the bottom bar. */
export default function ShoppingListButton() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Stays mounted once opened, so closing it does not lose a typed list.
  const [opened, setOpened] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (HIDDEN.some((p) => pathname.startsWith(p))) return null;

  return (
    <div className="hidden md:block">
      {opened && (
        <section
          id="shopping-list-widget"
          aria-label="Список покупок"
          hidden={!open}
          className="fixed bottom-24 right-6 z-40 flex max-h-[calc(100dvh-8rem)] w-96 flex-col rounded-2xl border border-gray-200 bg-white shadow-2xl animate-slide-up"
        >
          <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-3">
            <h2 className="font-semibold">Корзина по списку покупок</h2>
            <Button variant="icon" size="sm" onClick={() => setOpen(false)} aria-label="Закрыть">
              <X className="size-4" />
            </Button>
          </div>
          <div className="overflow-y-auto overscroll-contain p-4">
            <p className="mb-3 text-xs text-gray-500">
              Напишите список или добавьте его фото. Список разбирает сервис ИИ, не пишите в нем имя и телефон.
            </p>
            <ShoppingListPanel onDone={() => setOpen(false)} />
          </div>
        </section>
      )}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setOpen(!open);
          setOpened(true);
        }}
        aria-expanded={open}
        aria-controls={opened ? "shopping-list-widget" : undefined}
        className="fixed bottom-6 right-6 z-30 flex cursor-pointer items-center gap-2 rounded-full bg-green-700 px-5 py-3 text-sm font-medium text-white shadow-lg transition-colors hover:bg-green-800"
      >
        <ListChecks className="size-5" aria-hidden />
        Список покупок
      </button>
    </div>
  );
}
