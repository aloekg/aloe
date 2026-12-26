import { describe, expect, it } from "vitest";
import { buildRepeatLines, isSamePhone } from "@/lib/repeat-order";

const line = (id: number, price: number, quantity = 1) => ({
  id,
  name: `Товар ${id}`,
  price,
  quantity,
  image_url: "",
});

const product = (id: number, price: number | null) => ({
  id,
  name: `Новое имя ${id}`,
  price,
  image_url: "https://x/large.webp",
  thumbnail_url: "https://x/thumb.webp",
});

describe("buildRepeatLines", () => {
  it("keeps the previous price with the current name and thumbnail, noting the catalogue's", () => {
    const { items } = buildRepeatLines([line(1, 100, 2)], [product(1, 120)]);
    expect(items).toEqual([
      { id: 1, name: "Новое имя 1", price: 100, quantity: 2, image_url: "https://x/thumb.webp", currentPrice: 120 },
    ]);
  });

  it("does not flag an unchanged price", () => {
    expect(buildRepeatLines([line(1, 100)], [product(1, 100)]).items[0].currentPrice).toBeUndefined();
  });

  it("takes the catalogue price when the old line had none", () => {
    expect(buildRepeatLines([line(1, 0)], [product(1, 120)]).items[0].price).toBe(120);
  });

  it("lists what cannot be sold now instead of adding it", () => {
    const result = buildRepeatLines([line(1, 100), line(2, 50)], [product(2, null)]);
    expect(result).toEqual({ items: [], unavailable: ["Товар 1", "Товар 2"] });
  });

  it("carries a custom line over as it was", () => {
    expect(buildRepeatLines([line(-1, 30, 3)], []).items).toEqual([line(-1, 30, 3)]);
  });
});

describe("isSamePhone", () => {
  it("matches spellings of one number", () => {
    expect(isSamePhone("+996 555 12-34-56", "0555 123456")).toBe(true);
  });

  it("rejects another or too short a number", () => {
    expect(isSamePhone("0555 123456", "0555 123457")).toBe(false);
    expect(isSamePhone("", "")).toBe(false);
  });
});
