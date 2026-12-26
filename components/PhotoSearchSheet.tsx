"use client";

import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import Image from "next/image";
import { searchByPhoto } from "@/app/shopping-list/actions";
import type { ListProduct, PhotoResult } from "@/lib/shopping-list";
import { shrinkPhoto } from "@/lib/shrink-photo";
import AddToCart from "./AddToCart";
import Currency from "./Currency";
import Sheet from "./Sheet";

// One photo is one paid request, however often the effect runs.
const requests = new WeakMap<File, Promise<PhotoResult>>();

function search(photo: File): Promise<PhotoResult> {
  let request = requests.get(photo);
  if (!request) {
    request = (async () => {
      const form = new FormData();
      form.set("photo", await shrinkPhoto(photo));
      return searchByPhoto(form);
    })().catch((e) => {
      console.error("[photo-search]", e);
      return { ok: false as const, error: "Не получилось распознать фото, попробуйте еще раз" };
    });
    requests.set(photo, request);
  }
  return request;
}

function Found({ product }: { product: ListProduct }) {
  return (
    <div className="rounded-lg border border-gray-200 p-3 space-y-2">
      {/* A plain link: the sheet must be gone on the product page. */}
      <a href={`/product/${product.id}`} className="flex items-start gap-3">
        <Image src={product.image_url} alt="" width={64} height={64} className="size-16 object-contain" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm">{product.name}</span>
          <span className="block font-bold">
            {product.price} <Currency />
          </span>
        </span>
      </a>
      <AddToCart product={product} />
    </div>
  );
}

export default function PhotoSearchSheet({ photo, onClose }: { photo: File; onClose: () => void }) {
  const [state, setState] = useState<{ photo: File; result: PhotoResult } | null>(null);
  const result = state?.photo === photo ? state.result : null;

  useEffect(() => {
    let current = true;
    void search(photo).then((r) => current && setState({ photo, result: r }));
    return () => {
      current = false;
    };
  }, [photo]);

  return (
    <Sheet heading="Поиск по фото" onClose={onClose} width="md:max-w-md">
      <div className="space-y-3 px-4 pb-6" aria-live="polite">
        {!result && (
          <p className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
            <LoaderCircle className="size-4 animate-spin" aria-hidden /> Ищем товар…
          </p>
        )}
        {result && !result.ok && <p className="py-8 text-center text-sm text-gray-600">{result.error}</p>}
        {result?.ok && (
          <>
            <p className="text-xs text-gray-500">На фото: {result.name}</p>
            {result.exact ? (
              <Found product={result.exact} />
            ) : (
              <p className="text-sm text-gray-600">
                {result.similar.length > 0
                  ? "Точное совпадение не определили. Выберите подходящий:"
                  : "Такого товара не нашли."}
              </p>
            )}
            {result.similar.length > 0 && (
              <>
                {result.exact && <p className="pt-2 text-sm font-medium">Похожие</p>}
                {result.similar.map((p) => (
                  <Found key={p.id} product={p} />
                ))}
              </>
            )}
          </>
        )}
      </div>
    </Sheet>
  );
}
