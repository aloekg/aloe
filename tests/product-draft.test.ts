import { describe, expect, it } from "vitest";
import { buildDescription, draftOptions, matchBrand } from "@/lib/product-draft";

const empty = { intro: "", suits: [], features: [], usage: "", caution: "", composition: "", shelfLife: "" };

describe("buildDescription", () => {
  it("keeps the order of the headings and leaves out what is empty", () => {
    const text = buildDescription({
      ...empty,
      intro: "Порошок 3 кг.",
      composition: "ПАВ, отдушка.",
      suits: ["белого белья", " "],
    });
    expect(text).toBe("Порошок 3 кг.\n\n### Подходит для\n- белого белья\n\n### Состав\nПАВ, отдушка.");
  });

  it("writes without ё", () => {
    expect(buildDescription({ ...empty, intro: "Всё чисто" })).toBe("Все чисто");
  });
});

describe("matchBrand", () => {
  const brands = [{ id: 1, name: "L'Oreal" }];

  it("matches an existing brand however it is punctuated, and invents none", () => {
    expect(matchBrand("LOREAL", brands)).toBe(1);
    expect(matchBrand("Ariel", brands)).toBeNull();
    expect(matchBrand("", brands)).toBeNull();
  });
});

describe("draftOptions", () => {
  it("keeps only known characteristics", () => {
    expect(
      draftOptions([
        { name: "Объем", value: "500мл" },
        { name: "Запах", value: "роза" },
      ]),
    ).toEqual({ Объем: "500 мл" });
    expect(draftOptions([])).toBeNull();
    expect(draftOptions([{ name: "Тип средства", value: "Порошок, Чудо" }])).toEqual({ "Тип средства": "Порошок" });
    expect(draftOptions([{ name: "Тип средства", value: "Чудо" }])).toBeNull();
  });
});
