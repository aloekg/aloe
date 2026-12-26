import { MAX_RATING, MIN_RATING } from "@/lib/reviews";
import { normalizeText } from "@/lib/text";

export const MAX_FEEDBACK_COMMENT = 1000;

// A server action's argument types are erased at runtime. An empty comment is left out, so saving a
// new rating does not wipe what was written before.
export function parseFeedback(rating: unknown, comment: unknown): { rating: number; comment?: string } | null {
  if (typeof rating !== "number" || !Number.isInteger(rating)) return null;
  if (rating < MIN_RATING || rating > MAX_RATING) return null;
  const text = normalizeText(comment, MAX_FEEDBACK_COMMENT);
  return text ? { rating, comment: text } : { rating };
}
