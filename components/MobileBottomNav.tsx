"use client";

import { HandbagIcon, Heart, Home, ShoppingBasketIcon, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useIsClient } from "@/hooks/useIsClient";
import { cn } from "@/lib/cn";
import { useCart } from "@/store/cart";

// Only the static destinations prefetch: for /favorites and /profile, which render per request, a
// prefetch is a function invocation that brings nothing the tap would not fetch anyway.
const items: Array<{ href: string; icon: typeof Home; label: string; prefetch?: false }> = [
  { href: "/", icon: Home, label: "Главная" },
  { href: "/catalog", icon: HandbagIcon, label: "Каталог" },
  { href: "/favorites", icon: Heart, label: "Избранное", prefetch: false },
  { href: "/cart", icon: ShoppingBasketIcon, label: "Корзина" },
  { href: "/profile", icon: User, label: "Профиль", prefetch: false },
];

// Its height, 3.5rem and the safe area, is what the bars of the product and cart pages sit on.
export default function MobileBottomNav() {
  const pathname = usePathname();
  const count = useCart((s) => s.count());
  const isClient = useIsClient();

  const badge = isClient && count > 0 ? count : 0;

  return (
    <nav
      aria-label="Основная навигация"
      className="fixed inset-x-0 bottom-0 z-40 md:hidden border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid h-14 grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const counted = item.href === "/cart" && badge > 0;

          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={item.prefetch}
              aria-label={counted ? `${item.label}, товаров: ${badge}` : undefined}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 text-[11px] leading-none transition-colors",
                isActive ? "text-green-700 font-medium" : "text-gray-500",
              )}
            >
              <span className="relative">
                <Icon className="size-6" aria-hidden />
                {counted && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1.5 -right-2.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] text-white"
                  >
                    {badge > 9 ? "9+" : badge}
                  </span>
                )}
              </span>
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
