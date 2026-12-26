"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import Currency from "@/components/Currency";
import Pagination from "@/components/Pagination";
import { deliveryFreeNote, ORDER_STATUS } from "@/lib/constants";
import { isCustomOrderItem } from "@/lib/order-pricing";
import { orderCanBeReviewed } from "@/lib/reviews";
import { useCart } from "@/store/cart";
import { useToast } from "@/store/toast";
import type { Order, ProfileFields, ReviewWithProduct } from "@/types";
import PasswordChangeForm from "./PasswordChangeForm";
import ProfileForm from "./ProfileForm";
import ReviewsTab from "./ReviewsTab";

type TabKey = "orders" | "reviews" | "profile";

const TABS: { key: TabKey; label: string }[] = [
  { key: "orders", label: "История заказов" },
  { key: "reviews", label: "Отзывы" },
  { key: "profile", label: "Личные данные" },
];

export default function ProfileTabs({
  initial,
  passwordEmail,
  orders,
  page,
  totalPages,
  totalOrders,
  reviews,
}: {
  initial: ProfileFields | null;
  passwordEmail: string | null;
  orders: Order[];
  page: number;
  totalPages: number;
  totalOrders: number;
  reviews: ReviewWithProduct[];
}) {
  const [tab, setTab] = useState<TabKey>("orders");
  const addMany = useCart((s) => s.addMany);
  const show = useToast((s) => s.show);
  const router = useRouter();

  function repeatOrder(order: Order) {
    // A line the shop added by hand is not a product the cart or checkout can price.
    const products = order.items.filter((item) => !isCustomOrderItem(item));
    if (products.length === 0) {
      show("В этом заказе нет товаров из каталога", "error");
      return;
    }
    addMany(
      products.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        image_url: item.image_url,
        quantity: item.quantity,
      })),
    );
    show("Товары добавлены в корзину", "success");
    router.push("/cart");
  }

  return (
    <>
      <div
        role="tablist"
        aria-label="Разделы профиля"
        className="flex justify-start md:justify-center mb-6 gap-1 overflow-x-auto scrollbar-none"
      >
        {TABS.map(({ key, label }) => (
          <Button
            key={key}
            id={`profile-tab-${key}`}
            role="tab"
            aria-selected={tab === key}
            aria-controls={`profile-panel-${key}`}
            onClick={() => setTab(key)}
            className={`shrink-0 px-4 py-2 text-sm font-medium border-b-2 -mb-px whitespace-nowrap transition-colors ${
              tab === key ? "border-green-600 text-green-700" : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            {label}
            {key === "orders" && totalOrders > 0 && ` (${totalOrders})`}
            {key === "reviews" && reviews.length > 0 && ` (${reviews.length})`}
          </Button>
        ))}
      </div>

      {tab === "reviews" && (
        <div role="tabpanel" id="profile-panel-reviews" aria-labelledby="profile-tab-reviews">
          <ReviewsTab reviews={reviews} />
        </div>
      )}

      {tab === "profile" && (
        <div role="tabpanel" id="profile-panel-profile" aria-labelledby="profile-tab-profile">
          <ProfileForm
            initial={{ name: initial?.name ?? "", phone: initial?.phone ?? "", address: initial?.address ?? "" }}
          />
          {passwordEmail && <PasswordChangeForm email={passwordEmail} />}
        </div>
      )}

      {tab === "orders" && (
        <div role="tabpanel" id="profile-panel-orders" aria-labelledby="profile-tab-orders">
          {orders.length === 0 ? (
            <p className="text-gray-500 text-sm text-center">Заказов пока нет.</p>
          ) : (
            <>
              <div className="flex flex-col gap-4">
                {orders.map((order) => {
                  const s = (order.status && ORDER_STATUS[order.status]) || ORDER_STATUS.new;
                  return (
                    <div key={order.id} className="border border-gray-300 rounded-xl p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <p className="text-xs text-gray-500">
                            {new Date(order.created_at ?? 0).toLocaleDateString("ru-RU", {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })}
                          </p>
                          <p className="text-sm font-medium mt-0.5">Заказ #{order.id}</p>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${s.cls}`}>{s.label}</span>
                      </div>

                      <ul className="mb-3 divide-y divide-gray-100">
                        {order.items.map((item, i) => (
                          <li key={i} className="flex gap-3 py-2">
                            {/* A line the shop typed in has no picture: the space keeps the names aligned. */}
                            <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-gray-50">
                              {item.image_url && (
                                <Image src={item.image_url} alt="" fill sizes="48px" className="object-contain" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm text-gray-700 break-words">{item.name}</p>
                              <p className="mt-0.5 flex justify-between gap-3 text-sm">
                                <span className="text-gray-500">{item.quantity} шт</span>
                                <span className="font-medium whitespace-nowrap">
                                  {((item.price ?? 0) * item.quantity).toLocaleString("ru-RU")} <Currency />
                                </span>
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>

                      <dl className="space-y-1 border-t border-gray-300 pt-3 text-sm">
                        {order.delivery_type && (
                          <div className="flex justify-between gap-3 text-gray-500">
                            <dt>Доставка</dt>
                            <dd className="text-right">
                              {order.delivery_cost > 0 ? (
                                <>
                                  {order.delivery_cost.toLocaleString("ru-RU")} <Currency />
                                </>
                              ) : (
                                deliveryFreeNote(order.delivery_type)
                              )}
                            </dd>
                          </div>
                        )}
                        <div className="flex justify-between gap-3 text-base font-semibold">
                          <dt>Итого</dt>
                          <dd className="whitespace-nowrap">
                            {order.total.toLocaleString("ru-RU")} <Currency />
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-3 flex gap-2 *:flex-1 *:text-center sm:justify-end sm:*:flex-none">
                        {orderCanBeReviewed(order.status) && order.review_token && (
                          <Link
                            href={`/review/${order.review_token}`}
                            className="text-sm px-3 py-2 border border-gray-300 rounded-lg text-green-700 hover:bg-gray-50"
                          >
                            Оставить отзыв
                          </Link>
                        )}
                        <Button variant="secondary" onClick={() => repeatOrder(order)} className="text-sm px-3 py-2">
                          Повторить заказ
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <Pagination page={page} totalPages={totalPages} basePath="/profile" />
            </>
          )}
        </div>
      )}
    </>
  );
}
