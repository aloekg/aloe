// Fills «Объём», «Вес» and «Количество» in products.variant_options from the product name.
//
//   node scripts/fill-variant-options.mjs --env=prod                 # dry run
//   node scripts/fill-variant-options.mjs --env=prod --csv=out.csv   # dry run, saved for review
//   node scripts/fill-variant-options.mjs --env=prod --execute --i-know-this-is-production
//
// Only adds: an attribute already set is kept. A name that could be read two ways is skipped and listed.
import { writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { cartName, guessValue, parseVariantOptions } from "../lib/variants.ts";
import { resolveTarget } from "./lib/target.mjs";

const target = resolveTarget({ destructive: true });
const csv = process.argv.find((a) => a.startsWith("--csv="))?.slice(6);
const db = createClient(target.url, target.key);

const products = [];
for (let from = 0; ; from += 1000) {
  const { data, error } = await db
    .from("products")
    .select("id,name,variant_options")
    .order("id")
    .range(from, from + 999);
  if (error) throw new Error(error.message);
  products.push(...data);
  if (data.length < 1000) break;
}

const NUMBER = String.raw`\d+(?:[.,]\d+)?`;
const UNITS = { Объём: "мл|л", Вес: "кг|гр|г", Количество: "шт" };
// What a sane package holds, in мл, г and pieces: outside it the name has a typo or means something else.
const LIMITS = { Объём: [2, 30_000], Вес: [2, 30_000], Количество: [1, 2000] };
const SCALE = { мл: 1, л: 1000, г: 1, кг: 1000, шт: 1 };

/** Why the name cannot be read for this attribute, or null. */
function doubt(attribute, name, value) {
  const all = [...name.matchAll(new RegExp(`(${NUMBER})\\s*(?:${UNITS[attribute]})(?![а-яё])`, "gi"))];
  if (all.length > 1) return "несколько значений в названии";
  const before = name.slice(0, all[0].index);
  const after = name.slice(all[0].index + all[0][0].length);
  // «2.9+1 л», «4х100 г», «10 шт х 10», «до 2 кг». Not «0+ 2 л»: that plus is an age mark.
  if (/(\d\s*[x×х*/]\s*|\d\+|\d\s*[-–—]\s*|(^|[^а-яё])(от|до)\s+)$/i.test(before)) return "диапазон или набор";
  if (/^\.?\s*[x×х*+]\s*\d/i.test(after)) return "диапазон или набор";
  if (/[.,]\d{3}\s*(мл|гр|г)$/i.test(all[0][0])) return "разделитель тысяч";
  const [number, unit] = value.split(" ");
  const amount = Number(number.replace(",", ".")) * SCALE[unit];
  const [min, max] = LIMITS[attribute];
  return amount >= min && amount <= max ? null : "неправдоподобная величина";
}

const changes = [];
const skipped = [];
for (const product of products) {
  const current = parseVariantOptions(product.variant_options);
  const added = {};
  for (const attribute of Object.keys(UNITS)) {
    if (current[attribute]) continue;
    const value = guessValue(attribute, product.name);
    if (!value) continue;
    // On nappies a kilogram is the child's weight, not the pack's.
    if (attribute === "Вес" && /подгузник|трусик|пел[её]н/i.test(product.name)) continue;
    // «1 шт» tells nothing apart, and on tablets the grams are one tablet's.
    if (attribute === "Количество" && value === "1 шт") continue;
    if (attribute === "Вес" && parseFloat(value) < 30 && /таблет|капсул/i.test(product.name)) continue;
    const reason = doubt(attribute, product.name, value);
    if (reason) skipped.push({ ...product, value, reason });
    else added[attribute] = value;
  }
  if (Object.keys(added).length) changes.push({ ...product, added, options: { ...current, ...added } });
}

const count = (attribute) => changes.filter((c) => c.added[attribute]).length;
console.log(`products: ${products.length} · to write: ${changes.length} · skipped values: ${skipped.length}`);
for (const attribute of Object.keys(UNITS)) console.log(`  ${attribute}: ${count(attribute)}`);
// The cart appends what a name does not state; a value read from the name must never be appended.
const renamed = changes.filter((c) => cartName(c.name, c.added) !== c.name);
console.log(`would change a cart name: ${renamed.length}`);
for (const c of renamed.slice(0, 10)) console.log(`  ${c.id} ${c.name} -> ${cartName(c.name, c.added)}`);

if (csv) {
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [
    ...changes.map((c) => [c.id, c.name, c.added["Объём"], c.added["Вес"], c.added["Количество"], ""]),
    ...skipped.map((s) => [s.id, s.name, "", "", "", `пропущено: ${s.reason} (${s.value})`]),
  ];
  const lines = rows.map((r) => r.map(cell).join(","));
  writeFileSync(csv, `\ufeff${["id,Название,Объём,Вес,Количество,Примечание", ...lines].join("\n")}\n`);
}

if (!target.execute) {
  console.log("\ndry run — nothing written. Re-run with --execute.");
  process.exit(0);
}

let failed = 0;
for (let i = 0; i < changes.length; i += 20) {
  await Promise.all(
    changes.slice(i, i + 20).map(async ({ id, options }) => {
      const { error } = await db.from("products").update({ variant_options: options }).eq("id", id);
      if (error) {
        failed++;
        console.error(`${id}: ${error.message}`);
      }
    }),
  );
}
console.log(`written: ${changes.length - failed}, failed: ${failed}`);
