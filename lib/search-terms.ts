// "от жира" must find what says "жир": drop the small words and the endings, then match each stem.
const STOP_WORDS = new Set(["от", "для", "и", "в", "во", "на", "с", "со", "по", "из", "к", "под", "при"]);

const ENDING =
  /(ого|его|ому|ему|ыми|ими|ами|ями|ах|ях|ый|ий|ой|ая|яя|ое|ее|ые|ие|ую|юю|ых|их|ом|ем|ов|ев|ам|ям|[аеиоуыэюяйь])$/;

const MAX_TERMS = 8;

function stem(word: string): string {
  if (!/^[а-я]+$/.test(word) || word.length < 4) return word;
  const cut = word.replace(ENDING, "");
  return cut.length >= 3 ? cut : word;
}

const words = (query: string) =>
  query
    .toLowerCase()
    .replace(/ё/g, "е")
    .split(/[^\p{L}\p{N}+]+/u)
    .filter(Boolean);

// The query as one string, in the shape of products.search_text.
export function searchPhrase(query: string): string {
  return words(query).join(" ");
}

export function searchTerms(query: string): string[] {
  const all = words(query);
  // Alone, a small word is all there is to search for.
  const meaningful = all.filter((w) => !STOP_WORDS.has(w));
  return [...new Set((meaningful.length ? meaningful : all).map(stem))].slice(0, MAX_TERMS);
}
