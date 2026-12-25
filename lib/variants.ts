// A fixed list, not free text: «Объем», «Объём» and «Литраж» would become three rows on one product.
// The order here is the order of the rows on the product page.
export const VARIANT_ATTRIBUTES = ["Аромат", "Цвет", "Вид", "Объём", "Вес", "Количество", "Размер"] as const;
export type VariantAttribute = (typeof VARIANT_ATTRIBUTES)[number];
export type VariantOptions = Partial<Record<VariantAttribute, string>>;

// Two rows of buttons at most: more would fill a phone screen before the price.
export const MAX_VARIANT_ROWS = 2;
export const MAX_VARIANT_VALUE = 60;
export const MAX_VARIANTS = 50;

// What the photo shows. They share one row of buttons, «Белое · Горная свежесть»: a scent usually
// exists in one kind only, so separate rows would be mostly unavailable combinations. Label order.
const KIND: readonly VariantAttribute[] = ["Вид", "Цвет", "Аромат"];

// What an admin may type → how it is stored.
const UNIT_SPELLING: Record<string, string> = {
  мл: "мл",
  ml: "мл",
  л: "л",
  l: "л",
  г: "г",
  гр: "г",
  g: "г",
  кг: "кг",
  kg: "кг",
  шт: "шт",
};

/**
 * One spelling per size: «750мл», «750  МЛ» and «750 ml» are all «750 мл», so they cannot become
 * separate buttons. Anything that is not a plain number with a unit is only tidied of extra spaces.
 */
export function formatValue(attribute: VariantAttribute, value: string): string {
  const text = value.trim().replace(/\s+/g, " ");
  const match = /^(\d+(?:[.,]\d+)?) ?([a-zа-я]+)\.?$/i.exec(text);
  const unit = match && UNIT_SPELLING[match[2].toLowerCase()];
  if (unit) return `${match[1].replace(".", ",")} ${unit}`;
  if (attribute === "Количество" && /^\d+$/.test(text)) return `${text} шт`;
  return text;
}

/** A bare number for a volume or a weight says nothing: 1 may be a litre or a kilogram. */
export function missingUnit(options: VariantOptions): string | null {
  if (options["Объём"] && /^[\d.,]+$/.test(options["Объём"])) return "Объём: укажите мл или л";
  if (options["Вес"] && /^[\d.,]+$/.test(options["Вес"])) return "Вес: укажите г или кг";
  return null;
}

/** The stored jsonb as options; anything unrecognised is dropped. */
export function parseVariantOptions(raw: unknown): VariantOptions {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: VariantOptions = {};
  for (const attribute of VARIANT_ATTRIBUTES) {
    const value = (raw as Record<string, unknown>)[attribute];
    if (typeof value === "string" && value.trim()) out[attribute] = formatValue(attribute, value);
  }
  return out;
}

export function attributesOf(members: { options: VariantOptions }[]): VariantAttribute[] {
  return VARIANT_ATTRIBUTES.filter((a) => members.some((m) => m.options[a] != null));
}

type Axis = { attributes: VariantAttribute[]; pictured: boolean };

/** One row of buttons each: the kind attributes together, every size on its own. Only what differs. */
function axesOf(members: { options: VariantOptions }[]): Axis[] {
  const differing = attributesOf(members).filter((a) => new Set(members.flatMap((m) => m.options[a] ?? [])).size > 1);
  const kind = KIND.filter((a) => differing.includes(a));
  const sizes = differing.filter((a) => !KIND.includes(a));
  return [
    ...(kind.length ? [{ attributes: kind, pictured: true }] : []),
    ...sizes.map((a) => ({ attributes: [a], pictured: false })),
  ];
}

function axisValue(axis: Axis, options: VariantOptions): string {
  return axis.attributes.flatMap((a) => options[a] ?? []).join(" · ");
}

function axisTitle({ attributes }: Axis): string {
  return attributes.map((a, i) => (i ? a.toLowerCase() : a)).join(", ");
}

export type VariantMemberInput = { id: number; options: VariantOptions };

/**
 * A group as the admin saved it. Every member needs a value for every attribute, and no two the same
 * combination. Values differing only in case or spacing are one value, spelled as first typed.
 */
export function validateVariantGroup(
  members: VariantMemberInput[],
): { ok: true; members: VariantMemberInput[] } | { ok: false; error: string } {
  if (!Array.isArray(members) || members.length < 2) return { ok: false, error: "Нужно хотя бы два товара" };
  if (members.length > MAX_VARIANTS) return { ok: false, error: `Не больше ${MAX_VARIANTS} товаров в группе` };
  if (!members.every((m) => Number.isInteger(m?.id) && m.id > 0)) return { ok: false, error: "Некорректный товар" };
  if (new Set(members.map((m) => m.id)).size !== members.length) return { ok: false, error: "Товар указан дважды" };

  const parsed = members.map((m) => ({ id: m.id, options: parseVariantOptions(m.options) }));
  const attributes = attributesOf(parsed);
  if (attributes.length === 0) return { ok: false, error: "Добавьте характеристику, которой товары различаются" };

  const unitless = parsed.map((m) => missingUnit(m.options)).find(Boolean);
  if (unitless) return { ok: false, error: unitless };

  const spelling = new Map<string, string>();
  for (const member of parsed) {
    for (const attribute of attributes) {
      const value = member.options[attribute];
      if (!value) continue;
      if (value.length > MAX_VARIANT_VALUE) return { ok: false, error: `«${attribute}»: слишком длинное значение` };
      const key = `${attribute}:${value.toLowerCase().replace(/ё/g, "е")}`;
      if (!spelling.has(key)) spelling.set(key, value);
      member.options[attribute] = spelling.get(key)!;
    }
  }

  // Only what differs makes a row of buttons, so only that is required and limited. A value that is the
  // same everywhere (a single volume) may be filled in on one product at a time.
  const axes = axesOf(parsed);
  if (axes.length === 0) return { ok: false, error: "Впишите, чем товары различаются" };
  if (axes.length > MAX_VARIANT_ROWS) {
    return { ok: false, error: "Различаться может не больше двух вещей, например аромат и объём" };
  }
  const combos = new Set<string>();
  for (const member of parsed) {
    // Within the kind row one value is enough: a powder for colours may name no scent at all.
    const empty = axes.find((axis) => !axisValue(axis, member.options));
    if (empty) return { ok: false, error: `Заполните «${axisTitle(empty)}» у каждого товара` };
    const combo = axes.map((axis) => axisValue(axis, member.options)).join(" · ");
    if (combos.has(combo)) return { ok: false, error: `Два товара с одинаковым набором: ${combo}` };
    combos.add(combo);
  }
  return { ok: true, members: parsed };
}

const UNITS: Record<string, number> = { мл: 1, л: 1000, г: 1, гр: 1, кг: 1000, шт: 1 };
const SIZE_PATTERN = /(\d+(?:[.,]\d+)?)\s*(мл|кг|гр|л|г|шт)(?![а-яё])/i;

function amount(value: string): number | null {
  const match = SIZE_PATTERN.exec(value);
  return match ? Number(match[1].replace(",", ".")) * UNITS[match[2].toLowerCase()] : null;
}

/** 250 мл before 1 л; anything without a unit sorts as text, with numbers compared as numbers. */
export function compareValues(a: string, b: string): number {
  const x = amount(a);
  const y = amount(b);
  return x != null && y != null ? x - y : a.localeCompare(b, "ru", { numeric: true });
}

/** A starting value read from the product name, for the attributes a name usually states. */
export function guessValue(attribute: VariantAttribute, name: string): string {
  const units = { Объём: ["мл", "л"], Вес: ["г", "гр", "кг"], Количество: ["шт"] }[attribute as string];
  if (!units) return "";
  const all = [...name.matchAll(new RegExp(SIZE_PATTERN, "gi"))].filter((m) => units.includes(m[2].toLowerCase()));
  const last = all.at(-1);
  return last ? formatValue(attribute, `${last[1]} ${last[2]}`) : "";
}

export type Variant = {
  id: number;
  price: number;
  image_url: string;
  thumbnail_url: string | null;
  options: VariantOptions;
};

export type VariantRow = {
  title: string;
  pictured: boolean;
  current: string;
  choices: { value: string; variant: Variant; selected: boolean; exact: boolean }[];
};

/**
 * One row of buttons per axis. A button leads to the variant that changes only that row;
 * where there is none (`exact: false`), to the one sharing the most of the rest.
 */
export function buildVariantRows(variants: Variant[], currentId: number): VariantRow[] {
  const current = variants.find((v) => v.id === currentId);
  if (!current || variants.length < 2) return [];
  const axes = axesOf(variants);

  return axes.flatMap((axis) => {
    const selected = axisValue(axis, current.options);
    if (!selected) return [];
    const values = [...new Set(variants.map((v) => axisValue(axis, v.options)))].filter(Boolean).sort(compareValues);
    const others = axes.filter((a) => a !== axis);
    const shared = (v: Variant) =>
      others.filter((a) => axisValue(a, v.options) === axisValue(a, current.options)).length;

    const choices = values.map((value) => {
      const variant =
        value === selected
          ? current
          : variants.filter((v) => axisValue(axis, v.options) === value).sort((a, b) => shared(b) - shared(a))[0];
      return { value, variant, selected: value === selected, exact: shared(variant) === others.length };
    });
    return [{ title: axisTitle(axis), pictured: axis.pictured, current: selected, choices }];
  });
}

// «250 мл» and «250мл», «Ананас & Кокос» and «Ананас и кокос» must compare equal.
function words(text: string): string[] {
  return (
    text
      .toLowerCase()
      .replace(/ё/g, "е")
      .replace(/&/g, " и ")
      // «белья2,75 л» — a missing space must not hide the size.
      .replace(/([а-яa-z]{2})(\d)/g, "$1 $2")
      .replace(/(\d),(\d)/g, "$1.$2")
      .replace(/(\d)\s+(мл|кг|гр|л|г|шт)(?![а-я])/g, "$1$2")
      .replace(/(\d)гр(?![а-я])/g, "$1г")
      .split(/[^a-zа-я0-9.]+/)
      .map((w) => w.replace(/^\.+|\.+$/g, ""))
      .filter((w) => w.length > 1)
  );
}

/** Whether the name already states the value, allowing for a Russian ending («лимона» for «Лимон»). */
function states(name: string[], value: string): boolean {
  const wanted = words(value);
  return (
    wanted.length > 0 &&
    wanted.every((word) => {
      if (/\d/.test(word)) return name.includes(word);
      // A four-letter word keeps only its last letter as the ending: «Роза» is «розы», not «розмарин».
      if (word.length === 4 && /[аяыиоеуюь]$/.test(word)) {
        return name.some((w) => w.length <= 5 && w.startsWith(word.slice(0, 3)));
      }
      const stem = word.slice(0, Math.max(4, word.length - 2));
      return name.some((w) => w.startsWith(stem));
    })
  );
}

/**
 * The name as the cart and the order carry it: whatever tells this variant apart and the name leaves
 * out is added in brackets, so three «Средство для стекол, 500 мл» can be told apart by the admin.
 */
export function cartName(name: string, rawOptions: unknown): string {
  const options = parseVariantOptions(rawOptions);
  const stated = words(name);
  const missing = VARIANT_ATTRIBUTES.flatMap((a) => options[a] ?? []).filter((v) => !states(stated, v));
  return missing.length ? `${name} (${missing.join(", ")})` : name;
}
