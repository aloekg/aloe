"use client";

import { useRef, useState } from "react";
import { LoaderCircle, Sparkles } from "lucide-react";
import Button from "@/components/Button";
import { MAX_EXTRA_PHOTOS, type ProductDraft } from "@/lib/product-draft";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { generateProductDraft } from "./actions";

type Props = {
  name: string;
  imageUrl: string;
  onDraft: (draft: ProductDraft) => void;
};

export default function AiFillButton({ name, imageUrl, onDraft }: Props) {
  // The label on the back, where the composition and the directions are. Sent to be read, never stored.
  const [extra, setExtra] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function generate() {
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("name", name);
      form.set("imageUrl", imageUrl);
      for (const photo of extra) form.append("photo", await shrinkPhoto(photo));
      const result = await generateProductDraft(form);
      if (result.ok) onDraft(result.draft);
      else setError(result.error);
    } catch (e) {
      console.error("[product-draft]", e);
      setError("Не получилось, попробуйте еще раз");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2 rounded-lg border border-green-200 bg-green-50 p-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button
          variant="primary"
          onClick={generate}
          disabled={busy || (!imageUrl && extra.length === 0)}
          className="flex items-center gap-1.5"
        >
          {busy ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <Sparkles className="size-4" aria-hidden />
          )}
          {busy ? "Читаю фото…" : "Сгенерировать ИИ"}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            setExtra(Array.from(e.target.files ?? []).slice(0, MAX_EXTRA_PHOTOS));
            e.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="cursor-pointer text-sm text-green-700 hover:underline"
        >
          {extra.length ? `Фото этикетки: ${extra.length}` : "+ фото этикетки сзади"}
        </button>
      </div>
      <p className="text-xs text-gray-600">
        Заполнит по фото название, описание и характеристики. Проверьте перед сохранением: состав и способ применения
        видны только на этикетке сзади.
      </p>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
