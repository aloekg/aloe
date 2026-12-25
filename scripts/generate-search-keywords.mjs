// Fills products.search_keywords from the dictionaries in data/search-keywords.mjs.
//
//   node scripts/generate-search-keywords.mjs --env=stage                  # dry run
//   node scripts/generate-search-keywords.mjs --env=stage --execute        # only products that have none
//   node scripts/generate-search-keywords.mjs --env=stage --execute --overwrite
//
// --overwrite also replaces what was typed in the admin. --csv=<file> saves the result for review.
import { writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { BRANDS, CATEGORIES, NAME_RULES } from "./data/search-keywords.mjs";
import { resolveTarget } from "./lib/target.mjs";

const target = resolveTarget({ destructive: true });
const overwrite = process.argv.includes("--overwrite");
const csv = process.argv.find((a) => a.startsWith("--csv="))?.slice(6);
const db = createClient(target.url, target.key);

async function all(table, columns) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from(table)
      .select(columns)
      .order("id")
      .range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

const categories = new Map((await all("categories", "id,name,parent_id")).map((c) => [c.id, c]));
const brands = new Map((await all("brands", "id,name")).map((b) => [b.id, b.name]));
const products = await all("products", "id,name,category_id,brand_id,search_keywords");

function path(id) {
  const names = [];
  for (let c = categories.get(id); c; c = categories.get(c.parent_id)) names.unshift(c.name.trim());
  return names;
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const brandPatterns = Object.entries(BRANDS).map(([name, words]) => ({
  name,
  words,
  pattern: new RegExp(`(^|[^a-zа-я])${escape(name)}($|[^a-zа-я])`, "i"),
}));

const unmapped = new Set();

function keywordsFor(product) {
  const names = path(product.category_id);
  const parts = names.map((_, i) => CATEGORIES[names.slice(0, i + 1).join(" > ")]);
  if (names.length > 0 && !parts.some(Boolean)) unmapped.add(names.join(" > "));

  const brand = brands.get(product.brand_id)?.trim().toLowerCase();
  // Many products carry no brand_id but name the brand. Two-letter names are too ambiguous for that.
  for (const { name, words, pattern } of brandPatterns) {
    if (name === brand || (name.length > 2 && pattern.test(product.name))) parts.push(words);
  }
  for (const [pattern, words] of NAME_RULES) if (pattern.test(product.name)) parts.push(words);

  const words = parts
    .filter(Boolean)
    .flatMap((p) => p.split(","))
    .map((w) => w.trim());
  return [...new Set(words)].join(", ") || null;
}

const changes = [];
for (const product of products) {
  if (!overwrite && product.search_keywords) continue;
  const keywords = keywordsFor(product);
  if (keywords && keywords !== product.search_keywords) changes.push({ ...product, keywords });
}

console.log(`products: ${products.length} · to write: ${changes.length}`);
if (unmapped.size) console.log(`categories with no entry:\n  ${[...unmapped].join("\n  ")}`);
if (csv) {
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = changes.map((c) => [c.id, c.name, c.keywords].map(cell).join(","));
  writeFileSync(csv, `\ufeff${["id,Название,Ключевые слова", ...lines].join("\n")}\n`);
}

if (!target.execute) {
  console.log("\ndry run — nothing written. Re-run with --execute.");
  process.exit(0);
}

for (let i = 0; i < changes.length; i += 20) {
  const results = await Promise.all(
    changes.slice(i, i + 20).map((c) => db.from("products").update({ search_keywords: c.keywords }).eq("id", c.id)),
  );
  const failed = results.find((r) => r.error);
  if (failed) throw new Error(failed.error.message);
}
console.log("done");
