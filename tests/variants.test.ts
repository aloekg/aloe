import { describe, expect, it } from "vitest";
import {
  buildVariantRows,
  cartName,
  compareValues,
  formatValue,
  guessValue,
  parseVariantOptions,
  specsOf,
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
      { id: 1, options: { Аромат: "Ваниль", Объем: "250 мл" } },
      { id: 2, options: { Аромат: " ваниль ", Объем: "750 мл" } },
    ]);
    expect(result.ok && result.members[1].options).toEqual({ Аромат: "Ваниль", Объем: "750 мл" });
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
      "four rows",
      [
        { id: 1, options: { Вид: "а", Аромат: "а", Вес: "1 кг", Объем: "1 л" } },
        { id: 2, options: { Вид: "б", Аромат: "б", Вес: "2 кг", Объем: "2 л" } },
      ],
    ],
  ])("rejects %s", (_, members) => {
    expect(validateVariantGroup(members).ok).toBe(false);
  });
});

describe("a value shared by the group", () => {
  const members = [
    { id: 1, options: { Аромат: "Лимон", Объем: "500 мл" } },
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

describe("kind, scent and size", () => {
  const members = [
    { id: 1, options: { Вид: "Белое", Аромат: "Горная свежесть", Вес: "3 кг" } },
    { id: 2, options: { Вид: "Белое", Аромат: "Горная свежесть", Вес: "9 кг" } },
    { id: 3, options: { Вид: "Цветное", Вес: "3 кг" } },
    { id: 4, options: { Вид: "Белое и цветное", Аромат: "Лимон", Вес: "3 кг" } },
    { id: 5, options: { Вид: "Белое и цветное", Аромат: "Роза", Вес: "3 кг" } },
  ];
  const variants = members.map((m) => variant(m.id, m.options));
  const shown = (id: number) => buildVariantRows(variants, id).map((r) => [r.attribute, r.choices.map((c) => c.value)]);

  it("offers only the scents of the chosen kind", () => {
    expect(validateVariantGroup(members).ok).toBe(true);
    expect(shown(1)).toEqual([
      ["Вид", ["Белое", "Белое и цветное", "Цветное"]],
      ["Аромат", ["Горная свежесть"]],
      ["Вес", ["3 кг", "9 кг"]],
    ]);
    expect(shown(4)[1]).toEqual(["Аромат", ["Лимон", "Роза"]]);
  });

  it("drops the scent row where there is none, and never greys out the top row", () => {
    expect(shown(3).map(([a]) => a)).toEqual(["Вид", "Вес"]);
    const [kind] = buildVariantRows(variants, 2);
    expect(kind.choices.every((c) => c.exact)).toBe(true);
  });
});

describe("a value the group shares", () => {
  it("is still a row, with its one button", () => {
    const variants = [variant(1, { Аромат: "Лаванда", Вес: "810 г" }), variant(2, { Аромат: "Лаванда", Вес: "900 г" })];
    expect(buildVariantRows(variants, 1).map((r) => [r.attribute, r.choices.map((c) => c.value)])).toEqual([
      ["Аромат", ["Лаванда"]],
      ["Вес", ["810 г", "900 г"]],
    ]);
  });
});

describe("formatValue", () => {
  it.each(["750мл", "750 мл", "750  МЛ", " 750 ml ", "750 мл."])("stores %j as one spelling", (typed) => {
    expect(formatValue("Объем", typed)).toBe("750 мл");
  });

  it("tidies other sizes and leaves words alone", () => {
    expect(formatValue("Объем", "1.5л")).toBe("1,5 л");
    expect(formatValue("Вес", "125гр")).toBe("125 г");
    expect(formatValue("Количество", "30")).toBe("30 шт");
    expect(formatValue("Объем", "2х250 мл")).toBe("2х250 мл");
    expect(formatValue("Аромат", "  Морская   свежесть ")).toBe("Морская свежесть");
  });

  it("is required to have a unit for a volume", () => {
    const result = validateVariantGroup([
      { id: 1, options: { Объем: "750" } },
      { id: 2, options: { Объем: "250 мл" } },
    ]);
    expect(result).toEqual({ ok: false, error: "Объем: укажите мл или л" });
  });
});

describe("cartName", () => {
  it("adds only what the name leaves out", () => {
    expect(cartName("Средство для стекол, 500 мл", { Аромат: "Лимон", Объем: "500мл" })).toBe(
      "Средство для стекол, 500 мл (Лимон)",
    );
    expect(cartName("Cottage Ананас & Кокос, 750 мл", { Аромат: "Ананас и кокос", Объем: "750 мл" })).toBe(
      "Cottage Ананас & Кокос, 750 мл",
    );
    expect(cartName("Гель с ароматом лимона, 1,5 л", { Аромат: "Лимон", Объем: "1,5 л" })).toBe(
      "Гель с ароматом лимона, 1,5 л",
    );
    expect(cartName("Молочко 250 мл", { Объем: "50 мл" })).toBe("Молочко 250 мл (50 мл)");
    expect(cartName("Паста 780гр", { Вес: "780 г" })).toBe("Паста 780гр");
    expect(cartName("Гель для белья2,75 л", { Объем: "2,75 л" })).toBe("Гель для белья2,75 л");
    expect(cartName("Порошок с ароматом розы", { Вид: "Роза" })).toBe("Порошок с ароматом розы");
    expect(cartName("Гель с розмарином", { Вид: "Роза" })).toBe("Гель с розмарином (Роза)");
    expect(cartName("Порошок 3000г", { Вес: "3 кг" })).toBe("Порошок 3000г");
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
    expect(guessValue("Объем", "Cottage Молочко для душа Банан, 250 мл")).toBe("250 мл");
    expect(guessValue("Вес", "Порошок Миф 3кг")).toBe("3 кг");
    expect(guessValue("Объем", "Мыло 125 гр")).toBe("");
    expect(guessValue("Аромат", "Мыло 125 гр")).toBe("");
  });
});

describe("buildVariantRows", () => {
  const variants = [
    variant(1, { Аромат: "Ваниль", Объем: "250 мл" }),
    variant(2, { Аромат: "Ваниль", Объем: "750 мл" }),
    variant(3, { Аромат: "Банан", Объем: "250 мл" }),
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

  it("keeps the row of a value the pair shares, and shows nothing for a lone product", () => {
    const sameVolume = [variants[0], variants[2]];
    expect(buildVariantRows(sameVolume, 1).map((r) => [r.attribute, r.choices.length])).toEqual([
      ["Аромат", 2],
      ["Объем", 1],
    ]);
    expect(buildVariantRows([variants[0]], 1)).toEqual([]);
  });
});

describe("characteristics that only describe", () => {
  const options = { "Тип стирки": "Автомат", "Тип белья": "Белое", Вес: "3 кг" };

  it("are listed, without what the buttons already say", () => {
    expect(specsOf(options, ["Вес"])).toEqual([
      ["Тип белья", "Белое"],
      ["Тип стирки", "Автомат"],
    ]);
  });

  it("make no buttons and are not added to the name in the cart", () => {
    const variants = [variant(1, options), variant(2, { ...options, "Тип стирки": "Ручная", Вес: "9 кг" })];
    expect(buildVariantRows(variants, 1).map((r) => r.attribute)).toEqual(["Вес"]);
    expect(cartName("Порошок 3 кг", options)).toBe("Порошок 3 кг");
  });
});

describe("photos on the buttons", () => {
  const variant = (id: number, options: Record<string, string>) => ({
    id,
    price: 1,
    image_url: "",
    thumbnail_url: null,
    options,
  });
  const pictured = (rows: ReturnType<typeof buildVariantRows>) =>
    rows.filter((r) => r.pictured).map((r) => r.attribute);

  it("go to the scent when the kind differs too", () => {
    const rows = buildVariantRows(
      [variant(1, { Вид: "Белое", Аромат: "Роза" }), variant(2, { Вид: "Цветное", Аромат: "Лимон" })],
      1,
    );
    expect(pictured(rows)).toEqual(["Аромат"]);
  });

  it("go to the kind when the scent is the same everywhere", () => {
    const rows = buildVariantRows(
      [variant(1, { Вид: "Белое", Аромат: "Роза" }), variant(2, { Вид: "Цветное", Аромат: "Роза" })],
      1,
    );
    expect(pictured(rows)).toEqual(["Вид"]);
  });

  it("are left out when only the size differs", () => {
    const rows = buildVariantRows(
      [variant(1, { Аромат: "Роза", Объем: "1 л" }), variant(2, { Аромат: "Роза", Объем: "2 л" })],
      1,
    );
    expect(pictured(rows)).toEqual([]);
  });
});

describe("cartName and a one-letter size", () => {
  it("does not repeat a size the name already has", () => {
    expect(cartName("Перчатки, размер L, 50 пар", { Размер: "L" })).toBe("Перчатки, размер L, 50 пар");
    expect(cartName("Перчатки Wally Plastic", { Размер: "M" })).toBe("Перчатки Wally Plastic (M)");
  });
});

describe("sizes", () => {
  const diaper = (id: number, size: string, count: string): Variant => ({
    id,
    price: 100,
    image_url: "a.webp",
    thumbnail_url: null,
    options: { Размер: size, Количество: count },
  });
  const attributes = (variants: Variant[]) => buildVariantRows(variants, 1).map((r) => r.attribute);

  it("orders letter sizes from small to large", () => {
    expect(["XL", "M", "NB", "XXL", "L", "S"].sort(compareValues)).toEqual(["NB", "S", "M", "L", "XL", "XXL"]);
  });

  it("hides the counts that the size settles, and keeps the ones it does not", () => {
    expect(attributes([diaper(1, "M", "62 шт"), diaper(2, "L", "54 шт")])).toEqual(["Размер"]);
    expect(attributes([diaper(1, "M", "62 шт"), diaper(2, "M", "21 шт")])).toEqual(["Размер", "Количество"]);
  });

  it("does not repeat a diaper size the name already has", () => {
    expect(cartName("Huggies Ultra Comfort 4+ , для мальчиков", { Размер: "4+" })).toBe(
      "Huggies Ultra Comfort 4+ , для мальчиков",
    );
    expect(cartName("Huggies Elite Soft Подгузники 12-17 кг", { Размер: "5" })).toBe(
      "Huggies Elite Soft Подгузники 12-17 кг (5)",
    );
    expect(cartName("Пеленки SENI SOFT 90х60", { Размер: "90х60 см" })).toBe("Пеленки SENI SOFT 90х60");
  });

  it("does the same for counts settled by a pad's absorbency", () => {
    const pad = (id: number, drops: string, count: string): Variant => ({
      ...diaper(id, "", count),
      options: { Впитываемость: drops, Количество: count },
    });
    expect(attributes([pad(1, "4 капли", "10 шт"), pad(2, "6 капель", "7 шт")])).toEqual(["Впитываемость"]);
  });

  it("does not repeat a slashed size the name already has", () => {
    expect(cartName("Трусики гигиенические размер M/L 60-100см", { Размер: "M/L" })).toBe(
      "Трусики гигиенические размер M/L 60-100см",
    );
  });

  it("reads «чая» as the scent «Чай»", () => {
    expect(cartName("Мыло с экстрактом зеленого чая", { Аромат: "Зеленый чай" })).toBe(
      "Мыло с экстрактом зеленого чая",
    );
  });
});

describe("одно и то же значение в двух характеристиках", () => {
  const group = [variant(1, { Вид: "Лимон", Аромат: "Лимон" }), variant(2, { Вид: "Мята", Аромат: "Мята" })];

  it("не повторяет ряд кнопок и отдает фото оставшемуся", () => {
    const rows = buildVariantRows(group, 1);
    expect(rows.map((r) => [r.attribute, r.pictured])).toEqual([["Вид", true]]);
  });

  it("в корзине добавляет значение один раз", () => {
    expect(cartName("Порошок", { Вид: "Лимон", Аромат: "лимон" })).toBe("Порошок (лимон)");
  });

  it("читает старые ключи и значения с «е»", () => {
    expect(parseVariantOptions({ "Объ\u0451м": "1 л", Аромат: "Зел\u0451ный чай" })).toEqual({
      Объем: "1 л",
      Аромат: "Зеленый чай",
    });
  });
});
