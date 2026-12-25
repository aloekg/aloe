"use client";

import { useState } from "react";
import { X } from "lucide-react";
import Button from "@/components/Button";
import Currency from "@/components/Currency";
import type { OrderItem } from "@/types";
import { updateOrderItems } from "./actions";
import OrderLinesFields, { draftsTotal, parseDrafts, toDraft, type Draft } from "./OrderLinesFields";

type Props = {
  orderId: number;
  items: OrderItem[];
  onCancel: () => void;
  onSaved: (items: OrderItem[], total: number, deliveryCost: number) => void;
};

export default function OrderItemsEditor({ orderId, items: initial, onCancel, onSaved }: Props) {
  const [items, setItems] = useState<Draft[]>(() => initial.map(toDraft));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const itemsTotal = draftsTotal(items);

  async function handleSave() {
    const parsed = parseDrafts(items);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }

    setSaving(true);
    setError("");
    const result = await updateOrderItems(orderId, parsed.items);
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onSaved(result.items, result.total, result.deliveryCost);
  }

  return (
    <div className="mt-3 border-t border-gray-300 pt-3 space-y-3">
      <OrderLinesFields items={items} onChange={setItems} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-gray-500">
          Товары: <span className="font-medium text-gray-800">{itemsTotal}</span> <Currency />
        </p>
        <div className="flex gap-2">
          {error && <span className="text-xs text-red-600 self-center">{error}</span>}
          <Button
            type="button"
            onClick={onCancel}
            className="text-xs px-3 py-1.5 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 inline-flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" /> Отмена
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="text-xs px-3 py-1.5 bg-green-700 text-white rounded-lg hover:bg-green-800"
          >
            {saving ? "Сохраняем..." : "Сохранить"}
          </Button>
        </div>
      </div>
    </div>
  );
}
