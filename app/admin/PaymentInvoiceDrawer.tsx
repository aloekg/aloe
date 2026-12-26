"use client";

import { useEffect, useState } from "react";
import Currency from "@/components/Currency";
import { CONTACT_LIMITS } from "@/lib/text";
import { useToast } from "@/store/toast";
import { getPaymentInvoiceDraft } from "./actions";
import AdminDrawer from "./AdminDrawer";
import { fetchPaymentInvoiceFile, saveFile } from "./invoice-file";
import ShareInvoiceButton from "./ShareInvoiceButton";

export default function PaymentInvoiceDrawer({ orderId, onClose }: { orderId: number; onClose: () => void }) {
  const show = useToast((s) => s.show);
  const [draft, setDraft] = useState<{ number: number | null; total: number } | null>(null);
  const [payer, setPayer] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getPaymentInvoiceDraft(orderId)
      .then((result) => {
        if (cancelled) return;
        if (!result.ok) return setError(result.error);
        setDraft({ number: result.number, total: result.total });
        setPayer(result.payer);
      })
      .catch(() => {
        if (!cancelled) setError("Не удалось загрузить заказ");
      });
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  async function issue(): Promise<File | null> {
    setError("");
    const result = await fetchPaymentInvoiceFile(orderId, payer).catch(() => null);
    if (!result?.ok) {
      const message = result?.error ?? "Нет ответа от сервера";
      setError(message);
      show(message, "error");
      return null;
    }
    setDraft((prev) => prev && { ...prev, number: result.number });
    return result.file;
  }

  async function handleDownload() {
    setSaving(true);
    const file = await issue();
    if (file) saveFile(file);
    setSaving(false);
  }

  return (
    <AdminDrawer
      title={`Счет на оплату — заказ #${orderId}`}
      onClose={onClose}
      saving={saving}
      onSave={handleDownload}
      saveDisabled={!draft || !payer.trim()}
      saveLabel="Скачать счет"
      savingLabel="Готовим..."
      error={error}
    >
      {!draft ? (
        !error && <p className="text-sm text-gray-500">Загружаем...</p>
      ) : (
        <>
          <label className="block space-y-1">
            <span className="text-sm text-gray-600">Кому</span>
            <input
              type="text"
              value={payer}
              maxLength={CONTACT_LIMITS.name}
              placeholder={'ОсОО "Название"'}
              onChange={(e) => setPayer(e.target.value)}
              className="w-full border border-gray-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-700"
            />
          </label>
          <p className="text-sm text-gray-600">
            {draft.number
              ? `Счет № ${draft.number} уже выписан: номер и дата сохранятся.`
              : "Номер присвоится при первом скачивании."}
          </p>
          <p className="flex justify-between border-t border-gray-300 pt-3 font-semibold">
            <span>Сумма</span>
            <span className="text-green-700">
              {draft.total} <Currency />
            </span>
          </p>
          {payer.trim() && (
            <ShareInvoiceButton
              revision={`${payer}|${draft.total}`}
              load={issue}
              label="Поделиться счетом"
              className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"
            />
          )}
        </>
      )}
    </AdminDrawer>
  );
}
