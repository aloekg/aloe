import { compareValues, INFO_ATTRIBUTES, INFO_CHOICES, parseVariantOptions, type Attribute } from "@/lib/variants";

// Scent, colour, volume and weight stay out: they have too many values to be a list of buttons.
export const FILTER_ATTRIBUTES: readonly { attribute: Attribute; param: string }[] = [
  { attribute: "Тип средства", param: "form" },
  { attribute: "Тип товара", param: "kind" },
  { attribute: "Назначение", param: "use" },
  { attribute: "Тип белья", param: "laundry" },
  { attribute: "Тип стирки", param: "wash" },
  { attribute: "Тип волос", param: "hair" },
  { attribute: "Особенности", param: "feature" },
  { attribute: "Жесткость", param: "hardness" },
  { attribute: "Размер", param: "size" },
  { attribute: "Впитываемость", param: "absorb" },
];

// A filter few of the page's products fill would hide most of them as soon as it is used.
const MIN_SHARE = 0.2;

export type AttributeSelection = Partial<Record<Attribute, string[]>>;
export type Facet = { attribute: Attribute; values: string[] };

type Filterable = { variant_options?: unknown };

// Every count in the panel reads every product again.
const cache = new WeakMap<object, Partial<Record<Attribute, string[]>>>();

function valuesOf(product: Filterable): Partial<Record<Attribute, string[]>> {
  let values = cache.get(product);
  if (!values) {
    const options = parseVariantOptions(product.variant_options);
    values = {};
    for (const { attribute } of FILTER_ATTRIBUTES) {
      const value = options[attribute];
      if (!value) continue;
      // Only what describes may hold several, joined with a comma; «4,5 капель» is one size.
      const several = (INFO_ATTRIBUTES as readonly Attribute[]).includes(attribute);
      values[attribute] = several ? value.split(/,\s+/) : [value];
    }
    cache.set(product, values);
  }
  return values;
}

// The admin's own order where there is one, otherwise small to large.
function inOrder(attribute: Attribute, values: string[]): string[] {
  const choices = INFO_CHOICES[attribute];
  const place = (v: string) => {
    const i = choices?.indexOf(v) ?? -1;
    return i < 0 ? Infinity : i;
  };
  const leading = (v: string) => Number.parseFloat(v.replace(",", "."));
  return values.sort((a, b) => {
    if (place(a) !== place(b)) return place(a) - place(b);
    const x = leading(a);
    const y = leading(b);
    return x !== y && !Number.isNaN(x) && !Number.isNaN(y) ? x - y : compareValues(a, b);
  });
}

/** The filters a page offers, decided by all its products, not by the filtered ones. */
export function buildFacets(products: readonly Filterable[]): Facet[] {
  return FILTER_ATTRIBUTES.flatMap(({ attribute }) => {
    const found = new Set<string>();
    let filled = 0;
    for (const product of products) {
      const values = valuesOf(product)[attribute];
      if (!values) continue;
      filled++;
      for (const v of values) found.add(v);
    }
    if (found.size < 2 || filled < products.length * MIN_SHARE) return [];
    return [{ attribute, values: inOrder(attribute, [...found]) }];
  });
}

/** Any of the values within one attribute, every attribute among them. */
export function filterByAttributes<T extends Filterable>(
  products: readonly T[],
  selection: AttributeSelection,
): readonly T[] {
  const wanted = Object.entries(selection).filter(([, values]) => values.length > 0) as [Attribute, string[]][];
  if (wanted.length === 0) return products;
  return products.filter((p) => {
    const own = valuesOf(p);
    return wanted.every(([attribute, values]) => own[attribute]?.some((v) => values.includes(v)));
  });
}

export function selectedCount(selection: AttributeSelection): number {
  return Object.values(selection).reduce((n, values) => n + values.length, 0);
}

/** A value the page does not offer is dropped, so a stale link cannot empty it. */
export function parseAttributeParams(
  params: Record<string, string | string[] | undefined>,
  facets: readonly Facet[],
): AttributeSelection {
  const selection: AttributeSelection = {};
  for (const { attribute, param } of FILTER_ATTRIBUTES) {
    const offered = facets.find((f) => f.attribute === attribute)?.values;
    const asked = [params[param] ?? []].flat();
    const values = [...new Set(asked.filter((v) => offered?.includes(v)))];
    if (values.length) selection[attribute] = values;
  }
  return selection;
}

/** Every parameter, the empty ones too, so that clearing one removes it from the address. */
export function attributeParams(selection: AttributeSelection): Record<string, string[]> {
  return Object.fromEntries(FILTER_ATTRIBUTES.map(({ attribute, param }) => [param, selection[attribute] ?? []]));
}
