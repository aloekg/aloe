import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { buildVariantRows, type Variant } from "@/lib/variants";

type Props = {
  variants: Variant[];
  currentId: number;
  /** Inside the quick view the other variant replaces this one in the same sheet. */
  inSheet?: boolean;
};

export default function VariantPicker({ variants, currentId, inSheet }: Props) {
  const rows = buildVariantRows(variants, currentId);
  if (rows.length === 0) return null;

  return (
    <div className="space-y-3 mb-5">
      {rows.map(({ attribute, pictured, current, choices }) => (
        <div key={attribute}>
          <p className="text-sm text-gray-500 mb-1.5">
            {attribute}: <span className="text-gray-900 font-medium">{current}</span>
          </p>
          <ul className="flex flex-wrap gap-2">
            {choices.map(({ value, variant, selected, exact }) => {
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
                      <Image
                        src={variant.thumbnail_url || variant.image_url}
                        alt=""
                        fill
                        sizes="32px"
                        className="object-contain"
                      />
                    </span>
                  )}
                  {value}
                </>
              );
              const href = `/product/${variant.id}`;
              const label = { "aria-current": selected || undefined, title: exact ? undefined : "Другое сочетание" };

              return (
                <li key={value}>
                  {inSheet ? (
                    <Link href={href} replace scroll={false} prefetch={false} className={className} {...label}>
                      {content}
                    </Link>
                  ) : (
                    // A <Link> here would be intercepted into the quick view over the page.
                    <a href={href} className={className} {...label}>
                      {content}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
