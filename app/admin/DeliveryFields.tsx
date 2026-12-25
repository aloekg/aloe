"use client";

import Currency from "@/components/Currency";
import { DELIVERY_OPTIONS, deliveryFreeNote, getDeliveryCost } from "@/lib/constants";
import { parsePriceInput } from "@/lib/order-pricing";

type Props = {
  type: string;
  onTypeChange: (type: string) => void;
  manual: boolean;
  onManualChange: (manual: boolean) => void;
  cost: string;
  onCostChange: (cost: string) => void;
  itemsTotal: number;
  // Prefills the manual field; the tariff when absent.
  fallbackCost?: number;
};

export default function DeliveryFields({
  type,
  onTypeChange,
  manual,
  onManualChange,
  cost,
  onCostChange,
  itemsTotal,
  fallbackCost,
}: Props) {
  const tariff = getDeliveryCost(type, itemsTotal);

  function toggleManual(next: boolean) {
    onManualChange(next);
    if (next && !parsePriceInput(cost)) onCostChange(String(fallbackCost || tariff));
  }

  return (
    <>
      <select
        value={type}
        onChange={(e) => onTypeChange(e.target.value)}
        aria-label="Способ доставки"
        className="w-full border border-gray-500 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-green-700"
      >
        {DELIVERY_OPTIONS.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>

      <label className="flex items-center gap-2 text-sm text-gray-600">
        <input
          type="checkbox"
          checked={manual}
          onChange={(e) => toggleManual(e.target.checked)}
          className="accent-green-600"
        />
        Указать стоимость вручную
      </label>

      {manual ? (
        <div className="flex items-center gap-2 text-sm">
          <input
            type="text"
            inputMode="decimal"
            value={cost}
            onChange={(e) => onCostChange(e.target.value)}
            aria-label="Стоимость доставки"
            className="w-24 text-right border border-gray-500 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-green-700"
          />
          <Currency />
        </div>
      ) : (
        <p className="text-sm text-gray-500">
          Рассчитано:{" "}
          {tariff > 0 ? (
            <>
              {tariff} <Currency />
            </>
          ) : (
            deliveryFreeNote(type)
          )}
        </p>
      )}
    </>
  );
}
