import { describe, expect, it } from "vitest";
import { MAX_FEEDBACK_COMMENT, parseFeedback } from "@/lib/site-feedback";

describe("parseFeedback", () => {
  it("keeps a rating without a comment", () => {
    expect(parseFeedback(5, "  ")).toEqual({ rating: 5 });
    expect(parseFeedback(1, undefined)).toEqual({ rating: 1 });
  });

  it("trims and caps the comment", () => {
    expect(parseFeedback(4, " удобно ")).toEqual({ rating: 4, comment: "удобно" });
    expect(parseFeedback(4, "а".repeat(MAX_FEEDBACK_COMMENT + 5))?.comment).toHaveLength(MAX_FEEDBACK_COMMENT);
  });

  it("refuses what is not a rating", () => {
    for (const rating of [0, 6, 2.5, "5", null]) expect(parseFeedback(rating, "")).toBeNull();
  });
});
