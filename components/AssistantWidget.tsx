"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles, X } from "lucide-react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useFitAboveKeyboard } from "@/hooks/useFitAboveKeyboard";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/cn";
import AssistantAnnouncement, { forgetAnnouncement } from "./AssistantAnnouncement";
import Button from "./Button";

// On every page, and opened by few: its code is loaded on the first press.
const AssistantChat = dynamic(() => import("./AssistantChat"), {
  loading: () => <p className="py-8 text-center text-sm text-gray-500">Загрузка…</p>,
});

// Where it would sit on top of what the visitor came to do.
const HIDDEN = ["/cart", "/checkout", "/admin", "/auth"];

/** The assistant widget: a panel in the corner from md, a sheet from the bottom on a phone. */
export default function AssistantWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Stays mounted once opened, so closing it does not lose the conversation.
  const [opened, setOpened] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  // Only the phone's sheet covers the page, so only it stops the page from scrolling.
  const phone = useMediaQuery("(max-width: 767px)");
  const covering = open && phone && !HIDDEN.some((p) => pathname.startsWith(p));
  useBodyScrollLock(covering);
  useFitAboveKeyboard(sheetRef, covering);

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

  // On a phone a product page has its own bar there. Hidden rather than unmounted: the quick view changes
  // the path too, and the conversation must survive it.
  const onProduct = pathname.startsWith("/product/");
  const close = () => setOpen(false);
  const show = () => {
    setOpen(true);
    setOpened(true);
    forgetAnnouncement();
  };

  return (
    <div>
      {/* Not where the button is hidden: the news points at it. */}
      <AssistantAnnouncement allowed={!opened && !onProduct} onTry={show} />
      {opened && (
        <div hidden={!open}>
          <div className="fixed inset-0 z-50 bg-black/40 md:hidden" onClick={close} aria-hidden />
          <section
            ref={sheetRef}
            id="assistant-widget"
            aria-label="Помощник"
            className="fixed inset-x-0 bottom-0 z-50 flex h-[85dvh] flex-col rounded-t-2xl bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl animate-slide-up md:inset-x-auto md:right-6 md:bottom-24 md:z-40 md:h-[36rem] md:max-h-[calc(100dvh-8rem)] md:w-96 md:rounded-2xl md:border md:border-gray-200 md:pb-0"
          >
            <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-3">
              <h2 className="font-semibold">Помощник</h2>
              <Button variant="icon" size="md" onClick={close} aria-label="Закрыть">
                <X className="size-5" />
              </Button>
            </div>
            <AssistantChat onNavigate={close} />
          </section>
        </div>
      )}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? close() : show())}
        aria-expanded={open}
        aria-controls={opened ? "assistant-widget" : undefined}
        aria-label="Помощник"
        className={cn(
          "fixed right-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 flex size-13 cursor-pointer items-center justify-center gap-2 rounded-full bg-green-700 text-sm font-medium text-white shadow-lg transition-colors hover:bg-green-800 md:right-6 md:bottom-6 md:size-auto md:px-5 md:py-3",
          onProduct && "max-md:hidden",
        )}
      >
        <Sparkles className="size-6 md:size-5" aria-hidden />
        <span className="hidden md:inline">Помощник</span>
      </button>
    </div>
  );
}
