"use client";

import { useRef, useState } from "react";
import { Camera, Trash2, X } from "lucide-react";
import Image from "next/image";
import { MAX_LIST_CHARS, type ListProduct, type MatchedLine, type MatchResult } from "@/lib/shopping-list";
import { shrinkPhoto } from "@/lib/shrink-photo";
import Button from "./Button";
import Currency from "./Currency";
import QuantityStepper from "./QuantityStepper";

export type PickedProduct = ListProduct & { quantity: number };

type Props = {
  match: (form: FormData) => Promise<MatchResult>;
  onConfirm: (products: PickedProduct[], missing: string[]) => void;
  confirmLabel: string;
};

type Row = MatchedLine & { key: number; picked: number };

export default function ShoppingListMatcher({ match, onConfirm, confirmLabel }: Props) {
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [lines, setLines] = useState<MatchedLine[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.set("text", text);
      if (photo) form.set("photo", await shrinkPhoto(photo));
      const result = await match(form);
      if (result.ok) setLines(result.lines);
      else setError(result.error);
    } catch (e) {
      console.error("[shopping-list]", e);
      setError("Не получилось разобрать список, попробуйте еще раз");
    } finally {
      setBusy(false);
    }
  }

  if (!lines) {
    return (
      <div className="space-y-3">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={MAX_LIST_CHARS}
          rows={8}
          aria-label="Список покупок"
          placeholder={"Например:\nпорошок автомат 3 кг\nfairy 2 шт\nтуалетная бумага"}
          className="w-full rounded-lg border border-gray-500 px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-green-700"
        />
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            setPhoto(e.target.files?.[0] ?? null);
            e.target.value = "";
          }}
        />
        {photo ? (
          <p className="flex items-center gap-2 text-sm text-gray-700">
            <Camera className="size-4 shrink-0" aria-hidden />
            <span className="min-w-0 truncate">{photo.name}</span>
            <Button type="button" onClick={() => setPhoto(null)} aria-label="Убрать фото" className="text-gray-500">
              <X className="size-4" />
            </Button>
          </p>
        ) : (
          <Button
            type="button"
            variant="secondary"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-3 py-2"
          >
            <Camera className="size-4" aria-hidden /> Фото списка
          </Button>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={submit}
          disabled={busy || (!text.trim() && !photo)}
          className="w-full"
        >
          {busy ? "Подбираем товары…" : "Подобрать товары"}
        </Button>
      </div>
    );
  }

  return <MatchedList lines={lines} confirmLabel={confirmLabel} onConfirm={onConfirm} onEdit={() => setLines(null)} />;
}

type ListProps = Pick<Props, "onConfirm" | "confirmLabel"> & { lines: MatchedLine[]; onEdit?: () => void };

/** What was found for each line, to check and correct before it is taken. */
export function MatchedList({ lines, confirmLabel, onConfirm, onEdit }: ListProps) {
  const [rows, setRows] = useState<Row[]>(() => lines.map((l, key) => ({ ...l, key, picked: l.products[0]?.id ?? 0 })));
  const [open, setOpen] = useState<number | null>(null);

  const found = rows.filter((r) => r.products.length > 0);
  const missing = rows.filter((r) => r.products.length === 0).map((r) => r.text);
  const picked = found.map((r) => ({ ...r.products.find((p) => p.id === r.picked)!, quantity: r.quantity }));
  const total = picked.reduce((sum, p) => sum + p.price * p.quantity, 0);
  const update = (key: number, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <div className="space-y-3">
      {found.map((row, i) => {
        const product = picked[i];
        return (
          <div key={row.key} className="rounded-lg border border-gray-200 p-3 space-y-2">
            <p className="text-xs text-gray-500 break-words">«{row.text}»</p>
            <div className="flex items-start gap-3">
              <Image src={product.image_url} alt="" width={64} height={64} className="size-16 object-contain" />
              <div className="min-w-0 flex-1">
                <p className="text-sm">{product.name}</p>
                <p className="font-bold">
                  {product.price} <Currency />
                </p>
              </div>
              <Button
                type="button"
                onClick={() => setRows((prev) => prev.filter((r) => r.key !== row.key))}
                aria-label={`Убрать ${product.name}`}
                className="text-red-400 hover:text-red-600"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="w-32">
                <QuantityStepper
                  quantity={row.quantity}
                  onDecrement={() => update(row.key, { quantity: Math.max(1, row.quantity - 1) })}
                  onIncrement={() => update(row.key, { quantity: row.quantity + 1 })}
                  label={product.name}
                  size="sm"
                  removeAtMinimum={false}
                />
              </div>
              {row.products.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setOpen(open === row.key ? null : row.key)}
                  aria-expanded={open === row.key}
                  className="text-sm text-green-700"
                >
                  {open === row.key ? "Свернуть" : `Другие варианты (${row.products.length - 1})`}
                </Button>
              )}
            </div>
            {open === row.key && (
              <div className="space-y-1 border-t border-gray-200 pt-2">
                {row.products
                  .filter((p) => p.id !== row.picked)
                  .map((p) => (
                    <Button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        update(row.key, { picked: p.id });
                        setOpen(null);
                      }}
                      className="flex w-full items-center gap-3 rounded-lg p-1 text-left hover:bg-gray-50"
                    >
                      <Image src={p.image_url} alt="" width={40} height={40} className="size-10 object-contain" />
                      <span className="min-w-0 flex-1 text-sm">{p.name}</span>
                      <span className="shrink-0 text-sm text-gray-500">
                        {p.price} <Currency />
                      </span>
                    </Button>
                  ))}
              </div>
            )}
          </div>
        );
      })}

      {missing.length > 0 && (
        <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          <p className="font-medium">Не нашли:</p>
          <ul className="list-disc pl-5">
            {missing.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      )}

      <Button
        type="button"
        variant="primary"
        size="lg"
        disabled={picked.length === 0}
        onClick={() => onConfirm(picked, missing)}
        className="w-full"
      >
        {confirmLabel} · {Math.round(total * 100) / 100} <Currency />
      </Button>
      {onEdit && (
        <Button type="button" variant="secondary" size="lg" onClick={onEdit} className="w-full">
          Изменить список
        </Button>
      )}
    </div>
  );
}
