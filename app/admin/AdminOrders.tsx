"use client";

import { useCallback, useMemo, useState } from "react";
import { FaWhatsapp } from "react-icons/fa";
import { Download, FileText, Pencil, Repeat, Search, Truck, X } from "lucide-react";
import Button from "@/components/Button";
import Currency from "@/components/Currency";
import Pagination from "@/components/Pagination";
import { DELIVERY_OPTIONS, deliveryFreeNote, ORDER_STATUS } from "@/lib/constants";
import { itemsTotalOf } from "@/lib/order-pricing";
import { orderStatusMessage, whatsAppLink } from "@/lib/whatsapp";
import { useToast } from "@/store/toast";
import type { Order } from "@/types";
import { resendOrderNotification } from "./actions";
import { fetchInvoiceFile, saveFile } from "./invoice-file";
import OrderDeliveryEditor from "./OrderDeliveryEditor";
import OrderItemsEditor from "./OrderItemsEditor";
import OrderStatusSelect from "./OrderStatusSelect";
import PaymentInvoiceDrawer from "./PaymentInvoiceDrawer";
import RepeatOrderDrawer from "./RepeatOrderDrawer";
import ShareInvoiceButton from "./ShareInvoiceButton";
import { useAdminListNav, useDebouncedSearch } from "./useAdminListNav";

// The card's actions: large enough to tap, two to a row on a phone.
// A bordered button on a phone, a quiet link in the card's right column from `sm` up.
const ACTION =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 sm:gap-1 sm:border-0 sm:p-0 sm:text-gray-500 sm:hover:bg-transparent sm:hover:text-gray-700";

type OrderPatch = Partial<Pick<Order, "status" | "items" | "total" | "delivery_type" | "delivery_cost">>;

type Props = {
  orders: Order[];
  page: number;
  totalPages: number;
  total: number;
  q: string;
  statusFilter: string;
  statusCounts: Record<string, number>;
};

export default function AdminOrders({
  orders: initial,
  page,
  totalPages,
  total,
  q,
  statusFilter,
  statusCounts,
}: Props) {
  const navigate = useAdminListNav();
  const search = useDebouncedSearch(q, (value) => navigate({ q: value }));
  // One patch per order: total, items and delivery fee must move together.
  const [patches, setPatches] = useState<Record<number, OrderPatch>>({});
  const [editingOrderId, setEditingOrderId] = useState<number | null>(null);
  const [editingDeliveryId, setEditingDeliveryId] = useState<number | null>(null);

  const patchOrder = useCallback(
    (id: number, next: OrderPatch) => setPatches((prev) => ({ ...prev, [id]: { ...prev[id], ...next } })),
    [],
  );

  const orders = useMemo(() => initial.map((o) => ({ ...o, ...patches[o.id] })), [initial, patches]);

  const show = useToast((s) => s.show);
  const [resending, setResending] = useState<number | null>(null);
  const [notified, setNotified] = useState<Record<number, boolean>>({});

  const [repeatingId, setRepeatingId] = useState<number | null>(null);
  // Their email leaves after the response, so "not confirmed" would be premature until a reload.
  const [sending, setSending] = useState<Set<number>>(() => new Set());

  const [invoicingId, setInvoicingId] = useState<number | null>(null);
  const closeInvoicing = useCallback(() => setInvoicingId(null), []);

  const closeRepeat = useCallback(() => setRepeatingId(null), []);

  function handleRepeated(newOrderId: number) {
    setRepeatingId(null);
    setSending((prev) => new Set(prev).add(newOrderId));
    show(`Заказ #${newOrderId} создан`, "success");
    // Back to the unfiltered first page, where the new order is on top.
    if (q || statusFilter || page > 1) {
      search.reset();
      navigate({ q: "", status: "" });
    }
  }

  async function handleResend(orderId: number) {
    setResending(orderId);
    const result = await resendOrderNotification(orderId);
    setResending(null);
    if (result.ok) {
      setNotified((prev) => ({ ...prev, [orderId]: true }));
      show("Письмо отправлено", "success");
    } else {
      show(result.error, "error");
    }
  }

  const activeStatuses = useMemo(() => new Set(statusFilter ? statusFilter.split(",") : []), [statusFilter]);

  function toggleStatus(key: string) {
    const next = new Set(activeStatuses);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    navigate({ status: [...next].join(",") });
  }

  function handleStatusChange(orderId: number, status: string) {
    patchOrder(orderId, { status });
  }

  async function handleDownloadInvoice(orderId: number) {
    const file = await fetchInvoiceFile(orderId);
    if (file) saveFile(file);
  }

  return (
    <>
      <div className="flex gap-2 flex-wrap mb-5">
        {Object.entries(ORDER_STATUS).map(([key, { label, cls }]) => {
          const active = activeStatuses.has(key);
          return (
            <Button
              key={key}
              type="button"
              onClick={() => toggleStatus(key)}
              className={`text-xs font-medium px-2 py-1 rounded transition-all ${cls} ${
                active ? "ring-2 ring-offset-1 ring-current" : "opacity-70 hover:opacity-100"
              }`}
            >
              {label}: {statusCounts[key] ?? 0}
            </Button>
          );
        })}
        {activeStatuses.size > 0 && (
          <Button
            type="button"
            onClick={() => navigate({ status: "" })}
            className="text-xs text-gray-500 hover:text-gray-600 px-2 py-1"
          >
            Сбросить ✕
          </Button>
        )}
      </div>

      <div className="relative mb-5">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
        <input
          type="text"
          value={search.value}
          onChange={(e) => search.onChange(e.target.value)}
          placeholder="Поиск по имени или телефону..."
          className="w-full border border-gray-500 rounded-lg pl-9 pr-9 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-700"
        />
        {search.value && (
          <Button
            onClick={search.clear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-600"
          >
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>

      <p className="text-sm text-gray-500 mb-4">Заказов: {total}</p>

      {orders.length === 0 && (
        <p className="text-gray-500 text-sm">{q ? `Ничего не найдено по запросу «${q}»` : "Заказов пока нет"}</p>
      )}

      <div className="space-y-4">
        {orders.map((order) => {
          const date = order.created_at
            ? new Date(order.created_at).toLocaleString("ru-RU", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })
            : "—";

          // From the patched status, so the text follows the select just changed.
          const chatHref = whatsAppLink(
            order.customer_phone,
            orderStatusMessage({
              orderId: order.id,
              status: order.status,
              total: order.total,
              reviewToken: order.review_token,
            }),
          );

          // Everything the invoice prints: an edit in either editor must drop the held PDF.
          const invoiceRevision = [
            order.total,
            order.delivery_cost,
            ...(order.items ?? []).map((i) => `${i.id}x${i.quantity}@${i.price}`),
          ].join("|");

          return (
            // Two layouts from one markup. On a phone the wrappers dissolve (`contents`) and `order` stacks
            // date and status, customer, goods, buttons; from `sm` up the total, status and actions form a
            // column on the right of the customer, with the goods across the whole card below.
            <div
              key={order.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border border-gray-300 rounded-lg p-3 sm:p-4 hover:shadow-sm transition-shadow"
            >
              <div className="contents sm:block sm:min-w-0">
                <p className="order-1 self-center text-xs text-gray-500">
                  <span className="font-mono">#{order.id}</span> · {date}
                </p>

                {!(order.notified_at || notified[order.id] || sending.has(order.id)) && (
                  <div className="order-3 col-span-2 mt-2 flex w-fit flex-wrap items-center gap-x-2 gap-y-0.5 rounded border border-amber-200 bg-amber-50 px-2 py-1 text-xs text-amber-700">
                    <span>Отправка письма не подтверждена</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleResend(order.id)}
                      disabled={resending === order.id}
                    >
                      {resending === order.id ? "Отправляем..." : "Отправить"}
                    </Button>
                  </div>
                )}

                <div className="order-4 col-span-2 mt-2 min-w-0 space-y-1">
                  <p className="font-semibold break-words">{order.customer_name ?? "—"}</p>
                  <p className="text-sm text-gray-700">{order.customer_phone ?? "—"}</p>
                  <p className="text-sm break-words text-gray-700">{order.customer_address ?? "—"}</p>
                  {editingDeliveryId === order.id ? (
                    <OrderDeliveryEditor
                      orderId={order.id}
                      deliveryType={order.delivery_type}
                      deliveryCost={order.delivery_cost}
                      itemsTotal={itemsTotalOf(order.items ?? [])}
                      onCancel={() => setEditingDeliveryId(null)}
                      onSaved={(delivery_type, delivery_cost, total) => {
                        patchOrder(order.id, { delivery_type, delivery_cost, total });
                        setEditingDeliveryId(null);
                      }}
                    />
                  ) : (
                    <div className="flex items-start gap-2 text-sm text-gray-500">
                      <Truck className="mt-0.5 size-4 shrink-0" aria-hidden />
                      <p className="min-w-0 flex-1 sm:flex-initial">
                        {DELIVERY_OPTIONS.find((o) => o.id === order.delivery_type)?.label ??
                          order.delivery_type ??
                          "не указана"}
                        {" — "}
                        {order.delivery_cost > 0 ? (
                          <span className="whitespace-nowrap">
                            {order.delivery_cost} <Currency />
                          </span>
                        ) : (
                          // Not a flat «бесплатно»: regions is agreed by phone and urgent is paid to the courier.
                          deliveryFreeNote(order.delivery_type)
                        )}
                      </p>
                      <Button
                        type="button"
                        onClick={() => setEditingDeliveryId(order.id)}
                        aria-label="Изменить доставку"
                        className="shrink-0 p-1 text-gray-500 hover:text-gray-700"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                    </div>
                  )}
                  {order.comment && <p className="text-sm text-gray-500 italic break-words">💬 {order.comment}</p>}
                </div>
              </div>

              <div className="contents sm:flex sm:flex-col sm:items-end sm:gap-2">
                <p className="hidden text-xl font-bold text-green-700 sm:block">
                  {order.total} <Currency />
                </p>
                <div className="order-2">
                  <OrderStatusSelect
                    orderId={order.id}
                    currentStatus={order.status}
                    onStatusChange={handleStatusChange}
                  />
                </div>
                <div className="order-6 col-span-2 mt-3 grid grid-cols-2 gap-2 border-t border-gray-200 pt-3 sm:mt-0 sm:flex sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                  <Button type="button" onClick={() => handleDownloadInvoice(order.id)} className={ACTION}>
                    <Download className="size-3.5 shrink-0" /> Накладная
                  </Button>
                  <ShareInvoiceButton
                    revision={invoiceRevision}
                    load={() => fetchInvoiceFile(order.id)}
                    label="Отправить накладную"
                    className={ACTION}
                  />
                  <Button type="button" onClick={() => setInvoicingId(order.id)} className={ACTION}>
                    <FileText className="size-3.5 shrink-0" />
                    {order.invoice_number ? `Счет № ${order.invoice_number}` : "Счет на оплату"}
                  </Button>
                  <Button type="button" onClick={() => setRepeatingId(order.id)} className={ACTION}>
                    <Repeat className="size-3.5 shrink-0" /> Повторить
                  </Button>
                  {chatHref && (
                    <a
                      href={chatHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Откроет чат с готовым текстом — отправляете вы сами"
                      className={ACTION}
                    >
                      <FaWhatsapp className="size-3.5 shrink-0" aria-hidden /> Написать
                    </a>
                  )}
                </div>
              </div>

              <div className="order-5 col-span-2 mt-3 min-w-0 border-t border-gray-200 pt-3 sm:border-gray-300">
                {editingOrderId === order.id ? (
                  <OrderItemsEditor
                    orderId={order.id}
                    items={order.items}
                    onCancel={() => setEditingOrderId(null)}
                    onSaved={(items, total, delivery_cost) => {
                      patchOrder(order.id, { items, total, delivery_cost });
                      setEditingOrderId(null);
                    }}
                  />
                ) : (
                  <>
                    <div className="space-y-2">
                      {(order.items || []).map((item, i) => (
                        <div key={i} className="flex items-start justify-between gap-3 text-sm">
                          <span className="min-w-0 flex-1 text-gray-700">{item.name}</span>
                          <span className="shrink-0 whitespace-nowrap text-gray-500">
                            {item.quantity} × {item.price} <Currency />
                          </span>
                        </div>
                      ))}
                    </div>
                    <Button
                      type="button"
                      onClick={() => setEditingOrderId(order.id)}
                      className="mt-2 inline-flex items-center gap-1 py-1 text-xs text-green-700 hover:underline"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Изменить состав
                    </Button>
                  </>
                )}
                <div className="mt-2 flex items-baseline justify-between border-t border-gray-200 pt-2 sm:hidden">
                  <span className="text-sm text-gray-500">Итого</span>
                  <span className="text-xl font-bold text-green-700">
                    {order.total} <Currency />
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {invoicingId != null && <PaymentInvoiceDrawer orderId={invoicingId} onClose={closeInvoicing} />}

      {repeatingId != null && (
        <RepeatOrderDrawer orderId={repeatingId} onClose={closeRepeat} onCreated={handleRepeated} />
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={(p) => navigate({ page: p })} />
    </>
  );
}
