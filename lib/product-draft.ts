// What the «Сгенерировать ИИ» button fills in, and the rules of it that need no model.
import { withoutYo } from "@/lib/assistant";
import { ATTRIBUTES, INFO_CHOICES, parseVariantOptions, type Attribute, type VariantOptions } from "@/lib/variants";

export const MAX_EXTRA_PHOTOS = 3;

// The headings every description in the catalogue uses, in their order.
const SECTIONS = [
  ["suits", "Подходит для"],
  ["features", "Особенности"],
  ["usage", "Как пользоваться"],
  ["caution", "Меры предосторожности"],
  ["composition", "Состав"],
  ["shelfLife", "Срок хранения"],
] as const;

export type DescriptionParts = {
  intro: string;
  suits: string[];
  features: string[];
  usage: string;
  caution: string;
  composition: string;
  shelfLife: string;
};

export type ProductDraft = {
  name: string;
  description: string;
  variant_options: VariantOptions | null;
  brand_id: number | null;
  category_id: number | null;
  search_keywords: string;
};

/** A section with nothing to say is left out rather than filled with words. */
export function buildDescription(parts: DescriptionParts): string {
  const sections = SECTIONS.flatMap(([key, title]) => {
    const value = parts[key];
    const body = Array.isArray(value)
      ? value
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => `- ${line}`)
          .join("\n")
      : value.trim();
    return body ? [`### ${title}\n${body}`] : [];
  });
  return withoutYo([parts.intro.trim(), ...sections].filter(Boolean).join("\n\n"));
}

/** Only an existing brand: a new one would publish a page of its own. */
export function matchBrand(name: string, brands: { id: number; name: string }[]): number | null {
  const plain = (s: string) => withoutYo(s.toLowerCase()).replace(/[^a-zа-я0-9]/g, "");
  const wanted = plain(name);
  return (wanted && brands.find((b) => plain(b.name) === wanted)?.id) || null;
}

export function draftOptions(rows: { name: string; value: string }[]): VariantOptions | null {
  const known = rows.filter((r) => (ATTRIBUTES as string[]).includes(r.name));
  // Where the admin has a list of values, the filters read those and nothing else.
  const listed = known.flatMap((r) => {
    const choices = INFO_CHOICES[r.name as Attribute];
    const value = withoutYo(r.value);
    const kept = choices
      ? value
          .split(",")
          .map((v) => v.trim())
          .filter((v) => choices.includes(v))
      : [value];
    return kept.length ? [[r.name, kept.join(", ")]] : [];
  });
  const options = parseVariantOptions(Object.fromEntries(listed));
  return Object.keys(options).length ? options : null;
}
