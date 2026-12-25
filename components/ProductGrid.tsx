import { cn } from "@/lib/cn";

/**
 * `paged` is for pages of 24: every column count here divides 24, so a full page ends on a full row.
 * Without it the grid takes as many columns as fit, as the virtualized category list does.
 */
export default function ProductGrid({ children, paged }: { children: React.ReactNode; paged?: boolean }) {
  return (
    <div
      className={cn(
        "grid gap-4",
        paged
          ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8"
          : "grid-cols-[repeat(auto-fill,minmax(160px,1fr))]",
      )}
    >
      {children}
    </div>
  );
}
