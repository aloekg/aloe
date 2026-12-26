"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HeaderSnow } from "./Holiday";

export default function MobileHeader({
  children,
  title,
  withBackButton,
  withGoToMainButton,
}: {
  children?: React.ReactNode;
  title?: string;
  withBackButton?: boolean;
  withGoToMainButton?: boolean;
}) {
  const router = useRouter();

  return (
    // A fixed 72px rather than p-4 around the content: a search field and a title line are not the same
    // height, and the header used to change size from page to page. The home page's logo header matches it.
    <div className="flex items-center md:hidden sticky rounded-2xl top-0 bg-linear-to-t from-white to-green-100 h-18 px-4 z-50">
      <HeaderSnow />
      {withBackButton ? (
        <button
          onClick={() => router.back()}
          aria-label="Назад"
          className={"md:hidden absolute flex items-center bg-white rounded-full text-green-700 transition-colors p-2"}
        >
          <ArrowLeft className="size-5" />
        </button>
      ) : null}
      {withGoToMainButton ? (
        <Link href="/" aria-label="На главную" className="absolute">
          <ArrowLeft className="size-5" />
        </Link>
      ) : null}
      {/* An <h1>: pages pair it with a `hidden md:block` Title, so this is the only heading on a phone. */}
      {title ? <h1 className="flex-1 text-center text-xl font-medium">{title}</h1> : null}
      {children}
    </div>
  );
}
