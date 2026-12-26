import { describe, expect, it } from "vitest";
import {
  applyChoices,
  applyPhotoChoice,
  clampQuantity,
  cleanLines,
  MAX_LIST_LINES,
  photoQueries,
  takeInTurns,
  type ListProduct,
} from "@/lib/shopping-list";

const product = (id: number): ListProduct => ({ id, name: `Товар ${id}`, price: 100, image_url: "" });
const line = (text: string, quantity = 1, queries = [text]) => ({ text, quantity, queries });

describe("cleanLines", () => {
  it("drops lines with nothing to search for and repeated queries", () => {
    expect(cleanLines([line(" "), line("мыло", 2, ["мыло", "мыло", " "]), line("x", 1, [])])).toEqual([
      { text: "мыло", quantity: 2, queries: ["мыло"] },
    ]);
  });

  it("caps the number of lines and writes without «ё»", () => {
    const many = Array.from({ length: MAX_LIST_LINES + 5 }, () => line("щётка"));
    const cleaned = cleanLines(many);
    expect(cleaned).toHaveLength(MAX_LIST_LINES);
    expect(cleaned[0].text).toBe("щетка");
  });

  it("keeps a quantity whole and in range", () => {
    expect([0, -3, 2.4, 1000, Number.NaN].map(clampQuantity)).toEqual([1, 1, 2, 99, 1]);
  });
});

describe("applyChoices", () => {
  const lines = [line("мыло", 3), line("паста")];
  const candidates = [[product(1), product(2)], [product(3)]];

  it("puts the best first and keeps the alternatives", () => {
    const [first] = applyChoices(lines, candidates, [{ line: 0, best: 2, alternatives: [1, 2] }]);
    expect(first.quantity).toBe(3);
    expect(first.products.map((p) => p.id)).toEqual([2, 1]);
  });

  it("accepts no id that was not found for that line", () => {
    const [, second] = applyChoices(lines, candidates, [{ line: 1, best: 1, alternatives: [99] }]);
    expect(second.products).toEqual([]);
  });

  it("leaves a line without a choice as not found", () => {
    expect(applyChoices(lines, candidates, [{ line: 0, best: null, alternatives: [1] }])[0].products).toEqual([]);
  });
});

describe("applyPhotoChoice", () => {
  const candidates = [product(1), product(2)];

  it("keeps the exact product out of the similar ones", () => {
    const { exact, similar } = applyPhotoChoice(candidates, 1, [1, 2, 2, 9]);
    expect(exact?.id).toBe(1);
    expect(similar.map((p) => p.id)).toEqual([2]);
  });

  it("accepts no exact product the search did not find", () => {
    expect(applyPhotoChoice(candidates, 9, []).exact).toBeNull();
  });
});

describe("photo candidates", () => {
  it("always searches for the brand on its own", () => {
    expect(photoQueries("Dalli", ["Dalli Waschmittel", "Dalli", "средство для стирки"])).toEqual([
      "Dalli",
      "Dalli Waschmittel",
      "средство для стирки",
    ]);
    expect(photoQueries(" ", ["мыло"])).toEqual(["мыло"]);
  });

  it("takes from every query in turn", () => {
    const list = (...ids: number[]) => ids.map(product);
    expect(takeInTurns([list(1, 2, 3), list(4, 1, 5)], 4).map((p) => p.id)).toEqual([1, 4, 2, 3]);
    expect(takeInTurns([], 4)).toEqual([]);
  });
});
