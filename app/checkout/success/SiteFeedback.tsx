"use client";

import { useState, useTransition } from "react";
import RatingInput from "@/components/RatingInput";
import { MAX_FEEDBACK_COMMENT } from "@/lib/site-feedback";
import { sendSiteFeedback } from "./actions";

// The stars are saved on the tap: most people will not press one more button after them.
export default function SiteFeedback({ token }: { token: string }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function save(value: number, text?: string) {
    startTransition(async () => {
      const { ok } = await sendSiteFeedback(token, value, text).catch(() => ({ ok: false }));
      setFailed(!ok);
      if (ok && text) setSent(true);
    });
  }

  return (
    <section className="mt-8 rounded-xl border border-gray-300 p-4">
      <p className="text-sm font-medium mb-2">Как вам наш сайт?</p>
      <RatingInput
        name="site-rating"
        value={rating}
        onChange={(value) => {
          setRating(value);
          setSent(false);
          save(value);
        }}
      />

      {rating > 0 && !sent && (
        <form
          className="mt-3"
          onSubmit={(e) => {
            e.preventDefault();
            save(rating, comment);
          }}
        >
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={MAX_FEEDBACK_COMMENT}
            rows={3}
            aria-label="Комментарий о сайте"
            placeholder="Что было удобно, а что нет? Необязательно"
            className="w-full rounded-lg border border-gray-300 p-3 text-base md:text-sm focus:border-green-700 focus:outline-none"
          />
          <button
            type="submit"
            disabled={pending || !comment.trim()}
            className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
          >
            Отправить
          </button>
        </form>
      )}

      <p className="text-sm text-gray-500 empty:hidden mt-2" aria-live="polite">
        {failed ? "Не получилось отправить, попробуйте еще раз." : sent ? "Спасибо, мы все прочитаем!" : ""}
      </p>
    </section>
  );
}
