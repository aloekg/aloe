"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Sheet from "@/components/Sheet";
import { cn } from "@/lib/cn";

// More than this do not fit a phone's line or two, so the row scrolls there and offers the whole list.
const LONG_ROW = 4;

export type Choice = { value: string; id: number; image: string; selected: boolean; exact: boolean };

type Props = {
  attribute: string;
  current: string;
  pictured: boolean;
  choices: Choice[];
  /** Inside the quick view the other variant replaces this one in the same sheet. */
  inSheet?: boolean;
};

export default function VariantRow({ attribute, current, pictured, choices, inSheet }: Props) {
  const listRef = useRef<HTMLUListElement>(null);
  const [showAll, setShowAll] = useState(false);
  const long = choices.length > LONG_ROW;

  // The chosen button may sit far along the line; keep a little of its neighbour in sight.
  useEffect(() => {
    const list = listRef.current;
    const selected = list?.querySelector<HTMLElement>("[aria-current]")?.parentElement;
    if (list && selected) list.scrollLeft = selected.offsetLeft - 32;
  }, [current]);

  const chip = ({ value, id, image, selected, exact }: Choice) => {
    const className = cn(
      "flex items-center gap-2 min-h-10 rounded-lg border px-3 py-1 text-sm",
      pictured && "pl-1",
      selected ? "border-green-600 ring-1 ring-green-600" : "border-gray-300 hover:border-gray-500",
      !exact && "border-dashed text-gray-400",
    );
    const content = (
      <>
        {pictured && (
          <span className="relative size-8 shrink-0">
            <Image src={image} alt="" fill sizes="32px" className="object-contain" />
          </span>
        )}
        {value}
      </>
    );
    const href = `/product/${id}`;
    const props = {
      className,
      "aria-current": selected || undefined,
      title: exact ? undefined : "Другое сочетание",
      onClick: () => setShowAll(false),
    };

    return inSheet ? (
      <Link href={href} replace scroll={false} prefetch={false} {...props}>
        {content}
      </Link>
    ) : (
      // A <Link> here would be intercepted into the quick view over the page.
      <a href={href} {...props}>
        {content}
      </a>
    );
  };

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 mb-1.5">
        <p className="text-sm text-gray-500">
          {attribute}: <span className="text-gray-900 font-medium">{current}</span>
        </p>
        {long && (
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="md:hidden shrink-0 text-sm font-medium text-green-600 cursor-pointer"
          >
            Все ({choices.length})
          </button>
        )}
      </div>
      {/* `p-px` keeps the selected ring from being cut off by the scroller. */}
      <ul
        ref={listRef}
        className={cn("relative flex gap-2 p-px", long ? "overflow-x-auto scrollbar-none md:flex-wrap" : "flex-wrap")}
      >
        {choices.map((choice) => (
          <li key={choice.value} className={cn(long && "shrink-0 md:shrink")}>
            {chip(choice)}
          </li>
        ))}
      </ul>
      {showAll && (
        <Sheet heading={`${attribute} (${choices.length})`} onClose={() => setShowAll(false)} width="max-w-lg">
          <ul className="flex flex-wrap gap-2 px-4 pb-4">
            {choices.map((choice) => (
              <li key={choice.value}>{chip(choice)}</li>
            ))}
          </ul>
        </Sheet>
      )}
    </div>
  );
}
