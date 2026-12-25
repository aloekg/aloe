import { describe, expect, it } from "vitest";
import {
  buildVariantRows,
  cartName,
  compareValues,
  formatValue,
  guessValue,
  validateVariantGroup,
  type Variant,
} from "@/lib/variants";

const variant = (id: number, options: Variant["options"]): Variant => ({
  id,
  price: 100,
  image_url: `${id}.webp`,
  thumbnail_url: null,
  options,
});

describe("validateVariantGroup", () => {
  it("accepts a group and keeps the first spelling of a value", () => {
    const result = validateVariantGroup([
      { id: 1, options: { Аромат: "Ваниль", Объём: "250 мл" } },
      { id: 2, options: { Аромат: " ваниль ", Объём: "750 мл" } },
    ]);
    expect(result.ok && result.members[1].options).toEqual({ Аромат: "Ваниль", Объём: "750 мл" });
  });

  it.each([
    ["one product", [{ id: 1, options: { Аромат: "а" } }]],
    [
      "no attribute",
      [
        { id: 1, options: {} },
        { id: 2, options: {} },
      ],
    ],
    [
      "a missing value",
      [
        { id: 1, options: { Аромат: "а" } },
        { id: 2, options: {} },
      ],
    ],
    [
      "the same combination twice",
      [
        { id: 1, options: { Аромат: "а" } },
        { id: 2, options: { Аромат: "А" } },
      ],
    ],
    [
      "the same product twice",
      [
        { id: 1, options: { Аромат: "а" } },
        { id: 1, options: { Аромат: "б" } },
      ],
    ],
    [
      "three rows",
      [
        { id: 1, options: { Аромат: "а", Вес: "1 кг", Объём: "1 л" } },
        { id: 2, options: { Аромат: "в", Вес: "2 кг", Объём: "2 л" } },
      ],
    ],
  ])("rejects %s", (_, members) => {
    expect(validateVariantGroup(members).ok).toBe(false);
  });
});

describe("a value shared by the group", () => {
  const members = [
    { id: 1, options: { Аромат: "Лимон", Объём: "500 мл" } },
    { id: 2, options: { Аромат: "Яблоко" } },
  ];

  it("need not be filled in on every product", () => {
    expect(validateVariantGroup(members).ok).toBe(true);
  });

  it("does not make a button look unavailable", () => {
    const [scent] = buildVariantRows(
      members.map((m) => variant(m.id, m.options)),
      1,
    );
    expect(scent.choices.every((c) => c.exact)).toBe(true);
  });
});

describe("kind and scent", () => {
  const members = [
    { id: 1, options: { Вид: "Белое", Аромат: "Горная свежесть", Вес: "3 кг" } },
    { id: 2, options: { Вид: "Белое", Аромат: "Горная свежесть", Вес: "9 кг" } },
    { id: 3, options: { Вид: "Цветное", Вес: "3 кг" } },
    { id: 4, options: { Вид: "Белое и цветное", Аромат: "Лимон", Вес: "3 кг" } },
  ];

  it("share one row, and a product may name only one of them", () => {
    expect(validateVariantGroup(members).ok).toBe(true);
    const [kind, weight] = buildVariantRows(
      members.map((m) => variant(m.id, m.options)),
      1,
    );
    expect(kind.title).toBe("Вид, аромат");
    expect(kind.choices.map((c) => [c.value, c.exact])).toEqual([
      ["Белое · Горная свежесть", true],
      ["Белое и цветное · Лимон", true],
      ["Цветное", true],
    ]);
    expect(weight.title).toBe("Вес");
  });
});

describe("formatValue", () => {
  it.each(["750мл", "750 мл", "750  МЛ", " 750 ml ", "750 мл."])("stores %j as one spelling", (typed) => {
    expect(formatValue("Объём", typed)).toBe("750 мл");
  });

  it("tidies other sizes and leaves words alone", () => {
    expect(formatValue("Объём", "1.5л")).toBe("1,5 л");
    expect(formatValue("Вес", "125гр")).toBe("125 г");
    expect(formatValue("Количество", "30")).toBe("30 шт");
    expect(formatValue("Объём", "2х250 мл")).toBe("2х250 мл");
    expect(formatValue("Аромат", "  Морская   свежесть ")).toBe("Морская свежесть");
  });

  it("is required to have a unit for a volume", () => {
    const result = validateVariantGroup([
      { id: 1, options: { Объём: "750" } },
      { id: 2, options: { Объём: "250 мл" } },
    ]);
    expect(result).toEqual({ ok: false, error: "Объём: укажите мл или л" });
  });
});

describe("cartName", () => {
  it("adds only what the name leaves out", () => {
    expect(cartName("Средство для стекол, 500 мл", { Аромат: "Лимон", Объём: "500мл" })).toBe(
      "Средство для стекол, 500 мл (Лимон)",
    );
    expect(cartName("Cottage Ананас & Кокос, 750 мл", { Аромат: "Ананас и кокос", Объём: "750 мл" })).toBe(
      "Cottage Ананас & Кокос, 750 мл",
    );
    expect(cartName("Гель с ароматом лимона, 1,5 л", { Аромат: "Лимон", Объём: "1,5 л" })).toBe(
      "Гель с ароматом лимона, 1,5 л",
    );
    expect(cartName("Молочко 250 мл", { Объём: "50 мл" })).toBe("Молочко 250 мл (50 мл)");
    expect(cartName("Паста 780гр", { Вес: "780 г" })).toBe("Паста 780гр");
    expect(cartName("Гель для белья2,75 л", { Объём: "2,75 л" })).toBe("Гель для белья2,75 л");
    expect(cartName("Порошок с ароматом розы", { Вид: "Роза" })).toBe("Порошок с ароматом розы");
    expect(cartName("Гель с розмарином", { Вид: "Роза" })).toBe("Гель с розмарином (Роза)");
    expect(cartName("Мыло", null)).toBe("Мыло");
  });
});

describe("compareValues", () => {
  it("orders sizes by amount, not by text", () => {
    expect(["1 л", "750 мл", "250 мл", "1,5 л"].sort(compareValues)).toEqual(["250 мл", "750 мл", "1 л", "1,5 л"]);
  });
});

describe("guessValue", () => {
  it("reads the size from the name", () => {
    expect(guessValue("Объём", "Cottage Молочко для душа Банан, 250 мл")).toBe("250 мл");
    expect(guessValue("Вес", "Порошок Миф 3кг")).toBe("3 кг");
    expect(guessValue("Объём", "Мыло 125 гр")).toBe("");
    expect(guessValue("Аромат", "Мыло 125 гр")).toBe("");
  });
});

describe("buildVariantRows", () => {
  const variants = [
    variant(1, { Аромат: "Ваниль", Объём: "250 мл" }),
    variant(2, { Аромат: "Ваниль", Объём: "750 мл" }),
    variant(3, { Аромат: "Банан", Объём: "250 мл" }),
  ];

  it("keeps the other attribute when switching one", () => {
    const [scent, volume] = buildVariantRows(variants, 1);
    expect(scent.choices.map((c) => [c.value, c.variant.id, c.exact])).toEqual([
      ["Банан", 3, true],
      ["Ваниль", 1, true],
    ]);
    expect(volume.choices.map((c) => c.variant.id)).toEqual([1, 2]);
  });

  it("marks a combination that does not exist", () => {
    const [, volume] = buildVariantRows(variants, 3);
    expect(volume.choices[1]).toMatchObject({ value: "750 мл", exact: false });
    expect(volume.choices[1].variant.id).toBe(2);
  });

  it("shows no row for an attribute with a single value, and nothing for a lone product", () => {
    const sameVolume = [variants[0], variants[2]];
    expect(buildVariantRows(sameVolume, 1).map((r) => r.title)).toEqual(["Аромат"]);
    expect(buildVariantRows([variants[0]], 1)).toEqual([]);
  });
});
