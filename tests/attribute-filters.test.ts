import { describe, expect, it } from "vitest";
import {
  attributeParams,
  buildFacets,
  filterByAttributes,
  parseAttributeParams,
  selectedCount,
} from "@/lib/attribute-filters";

const p = (variant_options: Record<string, string>) => ({ variant_options });

const powder = p({ "Тип средства": "Порошок", "Тип белья": "Белое, Цветное" });
const gel = p({ "Тип средства": "Гель", "Тип белья": "Черное и темное" });
const bare = p({});
const all = [powder, gel, bare];

describe("buildFacets", () => {
  it("splits joined values and lists them in the admin's order", () => {
    expect(buildFacets(all)).toEqual([
      { attribute: "Тип средства", values: ["Порошок", "Гель"] },
      { attribute: "Тип белья", values: ["Белое", "Цветное", "Черное и темное"] },
    ]);
  });

  it("offers nothing that has a single value", () => {
    expect(buildFacets([powder, powder]).map((f) => f.attribute)).toEqual(["Тип белья"]);
  });

  it("offers nothing that under a fifth of the products fill", () => {
    const hard = [p({ Жесткость: "Мягкая" }), p({ Жесткость: "Средняя" })];
    const others = (n: number) => Array.from({ length: n }, () => p({}));
    expect(buildFacets([...hard, ...others(8)])).toHaveLength(1);
    expect(buildFacets([...hard, ...others(9)])).toEqual([]);
  });

  it("orders sizes small to large and keeps a decimal comma in one value", () => {
    const sizes = ["L", "S", "M"].map((v) => p({ Размер: v }));
    expect(buildFacets(sizes)[0].values).toEqual(["S", "M", "L"]);
    const drops = ["5 капель", "1,5 капли", "1 капля"].map((v) => p({ Впитываемость: v }));
    expect(buildFacets(drops)[0].values).toEqual(["1 капля", "1,5 капли", "5 капель"]);
  });
});

describe("filterByAttributes", () => {
  it("takes any value within one attribute", () => {
    expect(filterByAttributes(all, { "Тип средства": ["Порошок", "Гель"] })).toEqual([powder, gel]);
  });

  it("requires every attribute", () => {
    expect(filterByAttributes(all, { "Тип средства": ["Гель"], "Тип белья": ["Белое"] })).toEqual([]);
    expect(filterByAttributes(all, { "Тип средства": ["Порошок"], "Тип белья": ["Цветное"] })).toEqual([powder]);
  });

  it("returns everything when nothing is picked", () => {
    expect(filterByAttributes(all, { "Тип средства": [] })).toBe(all);
  });
});

describe("the address", () => {
  it("drops what the page does not offer", () => {
    const selection = parseAttributeParams({ form: ["Гель", "Гель", "Мыло"], hair: "Сухие" }, buildFacets(all));
    expect(selection).toEqual({ "Тип средства": ["Гель"] });
    expect(selectedCount(selection)).toBe(1);
  });

  it("names every parameter, so that a cleared one is removed", () => {
    const params = attributeParams({ "Тип средства": ["Гель"] });
    expect(params.form).toEqual(["Гель"]);
    expect(params.laundry).toEqual([]);
  });
});
