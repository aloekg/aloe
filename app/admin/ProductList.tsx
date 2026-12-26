"use client";

import { Pencil, Trash2 } from "lucide-react";
import Image from "next/image";
import Button from "@/components/Button";
import Currency from "@/components/Currency";
import { parseVariantOptions, VARIANT_ATTRIBUTES } from "@/lib/variants";
import type { ProductRecord } from "@/types";

// What tells one variant from another; the other characteristics would push the name out of the row.
function variantValues(raw: unknown) {
  const options = parseVariantOptions(raw);
  return VARIANT_ATTRIBUTES.flatMap((a) => options[a] ?? []).join(", ");
}

type Props = {
  products: ProductRecord[];
  selectedIds: Set<number>;
  onToggle: (id: number) => void;
  onToggleAll: () => void;
  onEdit: (product: ProductRecord) => void;
  onDelete: (id: number) => void;
};

export default function ProductList({ products, selectedIds, onToggle, onToggleAll, onEdit, onDelete }: Props) {
  if (products.length === 0) {
    return <p className="text-sm text-gray-500 py-6 text-center">Ничего не найдено</p>;
  }

  const allSelected = products.every((p) => selectedIds.has(p.id));

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2 px-3 py-1 text-xs text-gray-500 cursor-pointer select-none">
        <input type="checkbox" checked={allSelected} onChange={onToggleAll} className="w-4 h-4 accent-green-600" />
        Выбрать все
      </label>
      {products.map((p) => (
        <div key={p.id} className="flex items-start gap-3 border border-gray-200 rounded-lg p-3 hover:bg-gray-50">
          <input
            type="checkbox"
            checked={selectedIds.has(p.id)}
            onChange={() => onToggle(p.id)}
            className="mt-4 w-4 h-4 shrink-0 accent-green-600"
          />
          <div className="relative w-12 h-12 shrink-0 bg-gray-100 rounded overflow-hidden">
            {(p.thumbnail_url || p.image_url) && (
              <Image
                src={p.thumbnail_url || p.image_url!}
                alt={p.name}
                fill
                sizes="48px"
                className="object-contain p-1"
                unoptimized
              />
            )}
          </div>
          {/* On a phone the buttons share the price line, so the name and the badges have the whole width. */}
          <div className="grid flex-1 min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3">
            <p className="col-span-2 text-sm font-medium sm:col-span-1 sm:line-clamp-2">{p.name}</p>
            <p className="col-start-1 text-xs text-gray-500">
              {p.category} ·{" "}
              <span className="whitespace-nowrap">
                {p.price} <Currency />
              </span>
              {p.old_price ? ` (было ${p.old_price})` : ""} ·{" "}
              <span className="whitespace-nowrap">продано {p.purchase_count}</span>
            </p>
            <div className="col-start-2 flex gap-1 sm:row-span-3 sm:row-start-1">
              <Button variant="icon" onClick={() => onEdit(p)}>
                <Pencil className="w-4 h-4" />
              </Button>
              <Button variant="icon" iconColor="danger" onClick={() => onDelete(p.id)}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
            <div className="col-span-2 mt-1 flex min-w-0 flex-wrap gap-1 empty:hidden sm:col-span-1">
              {p.variant_group && (
                <span className="rounded bg-green-100 px-1.5 py-0.5 text-[10px] font-semibold text-green-800">
                  Варианты: {variantValues(p.variant_options)}
                </span>
              )}
              {!p.published && (
                <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">
                  Скрыт
                </span>
              )}
              {!p.category_id && (
                <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700">
                  Без категории
                </span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
