// A fixed list, not free text: «Объем», «Литры» and «Литраж» would become three rows on one product.
// The order here is the order of the rows on the product page.
export const VARIANT_ATTRIBUTES = [
  "Аромат",
  "Цвет",
  "Вид",
  "Впитываемость",
  "Размер",
  "Объем",
  "Вес",
  "Количество",
] as const;
export type VariantAttribute = (typeof VARIANT_ATTRIBUTES)[number];

// Said about a product, never a button: two powders are not variants of each other for both washing by
// machine. Listed under «Характеристики», in this order.
export const INFO_ATTRIBUTES = [
  "Тип средства",
  "Тип товара",
  "Назначение",
  "Тип волос",
  "Тип кожи",
  "SPF",
  "Жесткость",
  "Материал",
  "Слоев",
  "Вес ребенка",
  "Обхват талии",
  "Тип белья",
  "Тип стирки",
  "Особенности",
  "Стирок",
  "Страна",
] as const;
export const ATTRIBUTES = [...INFO_ATTRIBUTES, ...VARIANT_ATTRIBUTES];
export type Attribute = (typeof ATTRIBUTES)[number];
export type VariantOptions = Partial<Record<Attribute, string>>;

// The values filters will read, offered in the admin so one thing keeps one name. Several are joined
// with a comma.
export const INFO_CHOICES: Partial<Record<Attribute, readonly string[]>> = {
  "Тип средства": [
    "Порошок",
    "Гель",
    "Капсулы",
    "Таблетки",
    "Жидкость",
    "Спрей",
    "Пена",
    "Крем",
    "Паста",
    "Гранулы",
    "Соль",
    "Ополаскиватель",
    "Кондиционер",
    "Ароматические гранулы",
    "Пятновыводитель",
    "Отбеливатель",
    "Мыло",
    "Салфетки",
    "Подвеска",
    "Брусок",
    "Аэрозоль",
    "Диффузор",
    "Автоматический освежитель",
    "Сменный баллон",
    "Мелок",
    "Жидкое мыло",
    "Мыло-пенка",
    "Молочко",
    "Шампунь",
    "Сухой шампунь",
    "Бальзам",
    "Маска",
    "Краска",
    "Оксидант",
    "Пудра",
    "Лак",
    "Мусс",
    "Масло",
    "Скраб",
    "Лосьон",
    "Тоник",
    "Мицеллярная вода",
    "Патчи",
    "Тканевая маска",
    "Солнцезащитное средство",
    "Гигиеническая помада",
    "Дезодорант",
    "Антиперспирант",
    "Ролик",
    "Стик",
    "Присыпка",
    "Бомбочка для ванны",
    "Зубная паста",
    "Гель для зубов",
  ],
  "Тип товара": [
    "Губка",
    "Щетка",
    "Ершик",
    "Салфетка",
    "Тряпка",
    "Насадка для швабры",
    "Совок и щетка",
    "Перчатки",
    "Мусорный пакет",
    "Пакет",
    "Сумка",
    "Пищевая пленка",
    "Фольга",
    "Пергамент",
    "Батарейки",
    "Свечи",
    "Крючки",
    "Посуда и кухонные принадлежности",
    "Декор и свет",
    "Одноразовая посуда",
    "Туалетная бумага",
    "Бумажные полотенца",
    "Бумажные салфетки",
    "Подгузники",
    "Подгузники-трусики",
    "Пеленки",
    "Носовые платки",
    "Влажные салфетки",
    "Ватные палочки",
    "Ватные диски",
    "Мочалка",
    "Прокладки",
    "Ежедневные прокладки",
    "Тампоны",
    "Урологические прокладки",
    "Вкладыши для груди",
    "Трусики для рожениц",
    "Зубная щетка",
    "Зубная нить",
    "Бритва",
    "Сменные кассеты",
  ],
  Назначение: [
    "Посуда",
    "Посудомоечная машина",
    "Кухня и плита",
    "Ванная и сантехника",
    "Унитаз",
    "Стекла и зеркала",
    "Пол",
    "Ковры и мебель",
    "Люстры и хрусталь",
    "Холодильник",
    "Трубы",
    "Септики",
    "Стиральная машина",
    "Накипь",
    "Запахи",
    "Следы клея",
    "Кожа",
    "Воздух",
    "Насекомые",
    "Руки",
    "Электроника",
    "Автомобиль",
    "Сад",
    "Интимная гигиена",
    "Лицо",
    "Тело",
    "Ноги",
    "Губы",
    "Глаза",
    "Умывание",
    "Снятие макияжа",
    "Душ",
    "Ванна",
    "Бритье",
    "После бритья",
    "Депиляция",
    "Защита от солнца",
    "Укладка",
    "Термозащита",
    "Объем",
    "Восстановление",
    "Увлажнение",
    "Против перхоти",
    "Против выпадения",
    "Полость рта",
    "Десны",
    "Чувствительные зубы",
    "Отбеливание",
    "Защита от кариеса",
    "Свежее дыхание",
    "Универсальное",
  ],
  "Тип волос": ["Нормальные", "Жирные", "Сухие", "Окрашенные", "Поврежденные", "Тонкие", "Все типы"],
  "Тип кожи": ["Нормальная", "Сухая", "Жирная", "Комбинированная", "Чувствительная", "Все типы"],
  Жесткость: ["Ультрамягкая", "Мягкая", "Средняя", "Жесткая"],
  Материал: [
    "Микрофибра",
    "Поролон",
    "Металл",
    "Меламин",
    "Латекс",
    "Винил",
    "Винил и нитрил",
    "Нетканое полотно",
    "Алюминий",
    "Пластик",
    "Стекло",
    "Дерево",
    "Парафин",
    "Бамбук",
  ],
  "Тип белья": [
    "Белое",
    "Цветное",
    "Черное и темное",
    "Детское",
    "Деликатное",
    "Шерсть и шелк",
    "Спортивное",
    "Универсальное",
  ],
  "Тип стирки": ["Автомат", "Ручная", "Автомат и ручная"],
  Особенности: [
    "Концентрат",
    "Ночные",
    "Антибактериальный",
    "Гипоаллергенный",
    "Без запаха",
    "Без фосфатов",
    "Без хлора",
    "Эко",
    "Для детей",
    "Запасной блок",
    "Для мужчин",
    "2 в 1",
    "3 в 1",
    "Без аммиака",
    "Без фтора",
    "С фтором",
    "Без алкоголя",
    "Одноразовый",
  ],
};

// A row of buttons per attribute that differs: more would fill a phone screen before the price.
export const MAX_VARIANT_ROWS = 3;
export const MAX_VARIANT_VALUE = 60;
export const MAX_VARIANTS = 50;

// What the photo shows, in the order of their rows: each narrows the ones under it, so on «Белое» only
// its scents are offered. Sizes come after and are all shown.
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
export function formatValue(attribute: Attribute, value: string): string {
  const text = value.trim().replace(/\s+/g, " ").replace(/ё/g, "е").replace(/Ё/g, "Е");
  const match = /^(\d+(?:[.,]\d+)?) ?([a-zа-я]+)\.?$/i.exec(text);
  const unit = match && UNIT_SPELLING[match[2].toLowerCase()];
  if (unit) return `${match[1].replace(".", ",")} ${unit}`;
  if (attribute === "Количество" && /^\d+$/.test(text)) return `${text} шт`;
  return text;
}

/** A bare number for a volume or a weight says nothing: 1 may be a litre or a kilogram. */
export function missingUnit(options: VariantOptions): string | null {
  if (options["Объем"] && /^[\d.,]+$/.test(options["Объем"])) return "Объем: укажите мл или л";
  if (options["Вес"] && /^[\d.,]+$/.test(options["Вес"])) return "Вес: укажите г или кг";
  return null;
}

// The shop writes without «ё», and rows saved before that rule still carry these keys.
const LEGACY_KEYS: Partial<Record<Attribute, string>> = {
  Объем: "Объ\u0451м",
  Жесткость: "Ж\u0451сткость",
  Слоев: "Сло\u0451в",
  "Вес ребенка": "Вес реб\u0451нка",
};

/** The stored jsonb as options; anything unrecognised is dropped. */
export function parseVariantOptions(raw: unknown): VariantOptions {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: VariantOptions = {};
  for (const attribute of ATTRIBUTES) {
    const stored = raw as Record<string, unknown>;
    const value = stored[attribute] ?? stored[LEGACY_KEYS[attribute] ?? ""];
    if (typeof value === "string" && value.trim()) out[attribute] = formatValue(attribute, value);
  }
  return out;
}

/** What to list about one product, leaving out what is already shown. */
export function specsOf(raw: unknown, shown: readonly Attribute[] = []): [Attribute, string][] {
  const options = parseVariantOptions(raw);
  return ATTRIBUTES.flatMap((a) => (options[a] && !shown.includes(a) ? [[a, options[a]] as [Attribute, string]] : []));
}

/** The attributes that can make rows of buttons and that any member has. */
export function attributesOf(members: { options: VariantOptions }[]): VariantAttribute[] {
  return VARIANT_ATTRIBUTES.filter((a) => members.some((m) => m.options[a] != null));
}

// Top row first: what the photo shows, then the sizes.
const inRowOrder = (attributes: VariantAttribute[]) => [
  ...KIND.filter((a) => attributes.includes(a)),
  ...attributes.filter((a) => !KIND.includes(a)),
];

/** The attributes that tell the members apart, top row first. */
function rowsOf(members: { options: VariantOptions }[]): VariantAttribute[] {
  const differing = attributesOf(members).filter((a) => new Set(members.flatMap((m) => m.options[a] ?? [])).size > 1);
  return inRowOrder(differing);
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
  const rows = rowsOf(parsed);
  if (rows.length === 0) return { ok: false, error: "Впишите, чем товары различаются" };
  if (rows.length > MAX_VARIANT_ROWS) {
    return { ok: false, error: `Различаться может не больше ${MAX_VARIANT_ROWS} характеристик` };
  }
  const kinds = rows.filter((a) => KIND.includes(a));
  const combos = new Set<string>();
  for (const member of parsed) {
    const empty = rows.find((a) => !KIND.includes(a) && !member.options[a]);
    if (empty) return { ok: false, error: `Заполните «${empty}» у каждого товара` };
    // One of them is enough: a powder for colours may name no scent at all.
    if (kinds.length && !kinds.some((a) => member.options[a])) {
      return { ok: false, error: `Заполните «${kinds[0]}» у каждого товара` };
    }
    const combo = rows.flatMap((a) => member.options[a] ?? []).join(" · ");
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

/** S before L, 250 мл before 1 л; anything without a unit sorts as text, with numbers compared as numbers. */
export function compareValues(a: string, b: string): number {
  const i = SIZE_ORDER.indexOf(a.toUpperCase());
  const j = SIZE_ORDER.indexOf(b.toUpperCase());
  if (i >= 0 && j >= 0) return i - j;
  const x = amount(a);
  const y = amount(b);
  return x != null && y != null ? x - y : a.localeCompare(b, "ru", { numeric: true });
}

/** A starting value read from the product name, for the attributes a name usually states. */
export function guessValue(attribute: Attribute, name: string): string {
  const units = { Объем: ["мл", "л"], Вес: ["г", "гр", "кг"], Количество: ["шт"] }[attribute as string];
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
  attribute: VariantAttribute;
  pictured: boolean;
  current: string;
  choices: { value: string; variant: Variant; selected: boolean; exact: boolean }[];
};

function followsFromSize(variants: Variant[], rows: VariantAttribute[]): boolean {
  if (!rows.includes("Размер") && !rows.includes("Впитываемость")) return false;
  const above = rows.slice(0, rows.indexOf("Количество"));
  const counts = new Map<string, string>();
  return variants.every((v) => {
    const key = above.map((a) => v.options[a]).join("|");
    const count = v.options["Количество"] ?? "";
    if (!counts.has(key)) counts.set(key, count);
    return counts.get(key) === count;
  });
}

// Clothing and diaper sizes go from small to large, which the alphabet does not.
const SIZE_ORDER = ["NB", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];

/**
 * One row of buttons per attribute. A button keeps the rows above it and as much of those below as it
 * can. A scent the rows above rule out is left out; a size is shown anyway, marked `exact: false`.
 */
export function buildVariantRows(variants: Variant[], currentId: number): VariantRow[] {
  const current = variants.find((v) => v.id === currentId);
  if (!current || variants.length < 2) return [];
  // A value the whole group shares is still shown, as its one button: it says what the product is.
  const rows = inRowOrder(attributesOf(variants));

  const built = rows.flatMap((attribute, index) => {
    const selected = current.options[attribute];
    // A diaper's size or a pad's drops may settle how many are in the pack: a row of counts would offer nothing of its own.
    if (!selected || (attribute === "Количество" && followsFromSize(variants, rows))) return [];
    const narrowed = KIND.includes(attribute);
    const same = (v: Variant, a: VariantAttribute) => v.options[a] === current.options[a];
    const fits = (v: Variant) => rows.slice(0, index).every((a) => same(v, a));
    // A row above outweighs any number of rows below.
    const score = (v: Variant) => rows.reduce((sum, a, i) => sum + (same(v, a) ? 2 ** (rows.length - i) : 0), 0);
    const pool = narrowed ? variants.filter(fits) : variants;
    const values = [...new Set(pool.flatMap((v) => v.options[attribute] ?? []))].sort(compareValues);
    // «Вид: Лимон» and then «Аромат: Лимон» as its only button says the same thing twice.
    const repeats =
      narrowed &&
      values.length === 1 &&
      rows.slice(0, index).some((a) => current.options[a]?.toLowerCase() === selected.toLowerCase());
    if (repeats) return [];

    const choices = values.map((value) => {
      const variant =
        value === selected
          ? current
          : variants.filter((v) => v.options[attribute] === value).sort((a, b) => score(b) - score(a))[0];
      return { value, variant, selected: value === selected, exact: fits(variant) };
    });
    return [{ attribute, pictured: false, current: selected, choices }];
  });

  // Photos in one row only — the same pack twice says nothing and costs a phone two lines. The first of
  // these that is shown and offers a choice gets them.
  const photoRow = (["Цвет", "Аромат", "Вид"] as const).find(
    (a) => built.some((r) => r.attribute === a) && new Set(variants.flatMap((v) => v.options[a] ?? [])).size > 1,
  );
  return built.map((r) => ({ ...r, pictured: r.attribute === photoRow }));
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
      // «90х60» and «90х60 см» are one size.
      .replace(/(\d)\s*см(?![а-я])/g, "$1")
      .split(/[^a-zа-я0-9.]+/)
      .map((w) => w.replace(/^\.+|\.+$/g, ""))
      .filter((w) => w.length > 1)
  );
}

/** Whether the name already states the value, allowing for a Russian ending («лимона» for «Лимон»). */
function states(name: string[], value: string, raw: string): boolean {
  // A glove or diaper size is one character («M», «3», «4+»), which `words()` drops as noise. A digit
  // inside a range is not a size: «3-6 кг» does not say «3».
  // «M/L» is the same case: two sizes of one letter each.
  if (/^([sml]|\d\+?|x{0,3}[sml]\/x{0,3}[sml])$/i.test(value)) {
    const token = value.replace("+", "\\+");
    return new RegExp(`(?<![a-zа-яё0-9.,-])${token}(?![a-zа-яё0-9+-]|[.,]\\d)`, "i").test(raw);
  }
  const wanted = words(value);
  return (
    wanted.length > 0 &&
    wanted.every((word) => {
      if (/\d/.test(word)) return name.includes(word);
      // A four-letter word keeps only its last letter as the ending: «Роза» is «розы», not «розмарин».
      if (word.length === 4 && /[аяыиоеуюь]$/.test(word)) {
        return name.some((w) => w.length <= 5 && w.startsWith(word.slice(0, 3)));
      }
      // «чая» is «Чай».
      if (word.length === 3 && word.endsWith("й"))
        return name.some((w) => w.length === 3 && w.startsWith(word.slice(0, 2)));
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
  // The same amount in another unit is stated too: «3000г» says «3 кг».
  const sizes = [...name.matchAll(new RegExp(SIZE_PATTERN, "gi"))].map((m) => amount(m[0]));
  // «Вид» and «Аромат» may hold one word: it is added once.
  const values = VARIANT_ATTRIBUTES.flatMap((a) => options[a] ?? []);
  const unique = values.filter((v, i) => values.findIndex((w) => w.toLowerCase() === v.toLowerCase()) === i);
  const missing = unique.filter((v) => !states(stated, v, name) && !(amount(v) != null && sizes.includes(amount(v))));
  return missing.length ? `${name} (${missing.join(", ")})` : name;
}
