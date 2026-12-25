"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import Button from "@/components/Button";
import {
  ATTRIBUTES,
  formatValue,
  guessValue,
  INFO_CHOICES,
  MAX_VARIANT_VALUE,
  parseVariantOptions,
  type Attribute,
} from "@/lib/variants";
import { adminInputCls as inp } from "./admin-ui";

type Row = { attribute: Attribute; value: string };

type Props = {
  name: string;
  initial: unknown;
  onChange: (options: Partial<Record<Attribute, string>> | null) => void;
};

/** The product's own characteristics: «+», a name from the fixed list, a typed value. */
export default function VariantOptionsFields({ name, initial, onChange }: Props) {
  // Held as rows: an empty value is a normal state while typing, and parsed options drop it.
  const [rows, setRows] = useState<Row[]>(() =>
    Object.entries(parseVariantOptions(initial)).map(([attribute, value]) => ({
      attribute: attribute as Attribute,
      value,
    })),
  );
  const free = ATTRIBUTES.filter((a) => !rows.some((r) => r.attribute === a));

  function update(next: Row[]) {
    setRows(next);
    const filled = next.filter((r) => r.value.trim()).map((r) => [r.attribute, r.value]);
    onChange(filled.length ? Object.fromEntries(filled) : null);
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-gray-600">Характеристики</p>
      {rows.map((row, i) => (
        <div key={row.attribute} className="flex items-center gap-2">
          <select
            value={row.attribute}
            onChange={(e) => {
              const attribute = e.target.value as Attribute;
              update(rows.map((r, j) => (j === i ? { attribute, value: r.value } : r)));
            }}
            aria-label="Характеристика"
            className={`${inp} w-36! shrink-0`}
          >
            {[row.attribute, ...free].map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <input
            value={row.value}
            maxLength={MAX_VARIANT_VALUE}
            onBlur={() =>
              update(rows.map((r, j) => (j === i ? { ...r, value: formatValue(r.attribute, r.value) } : r)))
            }
            onChange={(e) => update(rows.map((r, j) => (j === i ? { ...r, value: e.target.value } : r)))}
            aria-label={row.attribute}
            list={INFO_CHOICES[row.attribute] && `choices-${i}`}
            className={inp}
          />
          {INFO_CHOICES[row.attribute] && (
            <datalist id={`choices-${i}`}>
              {INFO_CHOICES[row.attribute]!.map((v) => (
                <option key={v} value={v} />
              ))}
            </datalist>
          )}
          <Button
            type="button"
            onClick={() => update(rows.filter((_, j) => j !== i))}
            aria-label={`Убрать «${row.attribute}»`}
            className="shrink-0 text-gray-500 hover:text-red-600"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      ))}
      {free.length > 0 && (
        <Button
          type="button"
          onClick={() => update([...rows, { attribute: free[0], value: guessValue(free[0], name) }])}
          className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
        >
          <Plus className="w-3.5 h-3.5" /> Добавить
        </Button>
      )}
    </div>
  );
}
