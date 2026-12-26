"use client";

import { useEffect, useState } from "react";
import Button from "@/components/Button";
import Currency from "@/components/Currency";
import { DELIVERY_OPTIONS } from "@/lib/constants";
import { money, parsePriceInput, priceOrder } from "@/lib/order-pricing";
import type { RepeatDraft } from "@/lib/repeat-order";
import { CONTACT_LIMITS } from "@/lib/text";
import { useToast } from "@/store/toast";
import { createRepeatOrder, getRepeatDraft } from "./actions";
import AdminDrawer from "./AdminDrawer";
import DeliveryFields from "./DeliveryFields";
import OrderLinesFields, { draftsTotal, parseDrafts, toDraft, type Draft } from "./OrderLinesFields";

type Props = {
  orderId: number;
  onClose: () => void;
  onCreated: (newOrderId: number) => void;
};

const inputClass =
  "w-full border border-gray-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-700";

export default function RepeatOrderDrawer({ orderId, onClose, onCreated }: Props) {
  const show = useToast((s) => s.show);
  const [draft, setDraft] = useState<RepeatDraft | null>(null);
  const [contact, setContact] = useState({ name: "", phone: "", address: "", comment: "" });
  const [items, setItems] = useState<Draft[]>([]);
  const [type, setType] = useState<string>(DELIVERY_OPTIONS[0].id);
  const [manual, setManual] = useState(false);
  const [cost, setCost] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getRepeatDraft(orderId)
      .then((result) => {
        if (cancelled) return;
        if (!result.ok) {
          setError(result.error);
          return;
        }
        const { name, phone, address, deliveryType } = result.draft;
        setDraft(result.draft);
        setContact({ name, phone, address, comment: "" });
        setItems(result.draft.items.map(toDraft));
        if (DELIVERY_OPTIONS.some((o) => o.id === deliveryType)) setType(deliveryType!);
        const { previousManualCost } = result.draft;
        if (previousManualCost != null) {
          setManual(true);
          setCost(String(previousManualCost));
        }
      })
      .catch(() => {
        if (!cancelled) setError("Не удалось загрузить заказ");
      });
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  const itemsTotal = draftsTotal(items);
  const override = manual ? parsePriceInput(cost) : null;
  const { total } = priceOrder([{ price: itemsTotal, quantity: 1 }], type, override);

  // Lines still on the previous order's price, and lines already moved to the catalogue's.
  const outdated = items.filter((i) => i.currentPrice != null && parsePriceInput(i.price) !== i.currentPrice);
  const updated = items.filter((i) => i.currentPrice != null && parsePriceInput(i.price) === i.currentPrice);

  function updatePrices() {
    setItems((prev) => prev.map((i) => (i.currentPrice == null ? i : { ...i, price: String(i.currentPrice) })));
  }

  function restorePrices() {
    setItems((prev) => prev.map((i) => (i.previousPrice == null ? i : { ...i, price: String(i.previousPrice) })));
  }

  function fail(message: string) {
    // Toasted too: the drawer prints it at the top, out of sight under a long basket.
    setError(message);
    show(message, "error");
  }

  async function handleCreate() {
    const parsed = parseDrafts(items);
    if (!parsed.ok) return fail(parsed.error);
    if (manual && override == null) return fail("Укажите стоимость доставки числом");

    setSaving(true);
    setError("");
    try {
      const result = await createRepeatOrder(orderId, {
        ...contact,
        items: parsed.items,
        deliveryType: type,
        costOverride: override,
      });
      if (result.ok) return onCreated(result.orderId);
      fail(result.error);
    } catch {
      // The reply was lost, not necessarily the order.
      fail("Нет ответа от сервера. Проверьте список заказов, прежде чем создавать снова");
    }
    setSaving(false);
  }

  const field = (key: keyof typeof contact, label: string, maxLength: number) => (
    <label className="block space-y-1">
      <span className="text-sm text-gray-600">{label}</span>
      <input
        type="text"
        value={contact[key]}
        maxLength={maxLength}
        onChange={(e) => setContact((prev) => ({ ...prev, [key]: e.target.value }))}
        className={inputClass}
      />
    </label>
  );

  return (
    <AdminDrawer
      title={`Повтор заказа #${orderId}`}
      onClose={onClose}
      saving={saving}
      onSave={handleCreate}
      saveDisabled={!draft}
      saveLabel="Создать заказ"
      savingLabel="Создаем..."
      error={error}
      wide
    >
      {!draft ? (
        !error && <p className="text-sm text-gray-500">Загружаем...</p>
      ) : (
        <>
          {field("name", "Имя", CONTACT_LIMITS.name)}
          {field("phone", "Телефон", CONTACT_LIMITS.phone)}
          {field("address", "Адрес", CONTACT_LIMITS.address)}
          {field("comment", "Комментарий", 1000)}
          {draft.previousComment && <p className="text-xs text-gray-500">В прошлый раз: «{draft.previousComment}»</p>}

          {draft.unavailable.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">
              <p className="font-medium">Не добавлены — сейчас не продаются:</p>
              <ul className="list-disc pl-5">
                {draft.unavailable.map((name, i) => (
                  <li key={i}>{name}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-3">
            <p className="text-xs text-gray-500">Цены взяты из прошлого заказа.</p>
            {(outdated.length > 0 || updated.length > 0) && (
              <div className="flex flex-wrap gap-2">
                {outdated.length > 0 && (
                  <Button
                    type="button"
                    onClick={updatePrices}
                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    Актуализировать цены ({outdated.length})
                  </Button>
                )}
                {updated.length > 0 && (
                  <Button
                    type="button"
                    onClick={restorePrices}
                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    Вернуть прежние цены
                  </Button>
                )}
              </div>
            )}
            <OrderLinesFields items={items} onChange={setItems} />
          </div>

          <div className="space-y-2">
            <p className="text-sm text-gray-600">Доставка</p>
            <DeliveryFields
              type={type}
              onTypeChange={setType}
              manual={manual}
              onManualChange={setManual}
              cost={cost}
              onCostChange={setCost}
              itemsTotal={itemsTotal}
              fallbackCost={draft.previousManualCost ?? undefined}
            />
            {draft.previousManualCost != null && (
              <p className="text-xs text-gray-500">
                В прошлый раз доставка была {draft.previousManualCost} <Currency />
              </p>
            )}
          </div>

          <p className="flex justify-between border-t border-gray-300 pt-3 font-semibold">
            <span>Итого</span>
            <span className="text-green-700">
              {money(total)} <Currency />
            </span>
          </p>
        </>
      )}
    </AdminDrawer>
  );
}
