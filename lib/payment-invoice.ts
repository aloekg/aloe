import { money } from "@/lib/order-pricing";

export type Seller = { name: string; inn: string; account: string; bank: string; bik: string };

export type PaymentLine = { name: string; quantity: number; price: number; sum: number };

// From the environment: the repository is public, so bank details never live in the code.
export function sellerFromEnv(env: Record<string, string | undefined>): Seller | null {
  const seller = {
    name: env.INVOICE_SELLER_NAME?.trim() ?? "",
    inn: env.INVOICE_SELLER_INN?.trim() ?? "",
    account: env.INVOICE_SELLER_ACCOUNT?.trim() ?? "",
    bank: env.INVOICE_SELLER_BANK?.trim() ?? "",
    bik: env.INVOICE_SELLER_BIK?.trim() ?? "",
  };
  return Object.values(seller).every(Boolean) ? seller : null;
}

/** The order's lines, with delivery as one more line, so the total matches the order's. */
export function paymentLines(
  items: { name: string; price: number; quantity: number }[],
  deliveryCost: number,
): { lines: PaymentLine[]; total: number } {
  const lines = items.map(({ name, price, quantity }) => ({ name, price, quantity, sum: money(price * quantity) }));
  if (deliveryCost > 0) lines.push({ name: "Доставка", price: deliveryCost, quantity: 1, sum: deliveryCost });
  return { lines, total: money(lines.reduce((acc, line) => acc + line.sum, 0)) };
}

const HUNDREDS = [
  "",
  "сто",
  "двести",
  "триста",
  "четыреста",
  "пятьсот",
  "шестьсот",
  "семьсот",
  "восемьсот",
  "девятьсот",
];
const TENS = [
  "",
  "",
  "двадцать",
  "тридцать",
  "сорок",
  "пятьдесят",
  "шестьдесят",
  "семьдесят",
  "восемьдесят",
  "девяносто",
];
const TEENS = [
  "десять",
  "одиннадцать",
  "двенадцать",
  "тринадцать",
  "четырнадцать",
  "пятнадцать",
  "шестнадцать",
  "семнадцать",
  "восемнадцать",
  "девятнадцать",
];
const ONES = ["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"];

// Thousands are feminine: «одна тысяча», «две тысячи».
function triplet(n: number, feminine: boolean): string[] {
  const words = [HUNDREDS[Math.floor(n / 100)]];
  const rest = n % 100;
  if (rest >= 10 && rest < 20) words.push(TEENS[rest - 10]);
  else {
    const one = rest % 10;
    words.push(TENS[Math.floor(rest / 10)]);
    words.push(feminine && one === 1 ? "одна" : feminine && one === 2 ? "две" : ONES[one]);
  }
  return words.filter(Boolean);
}

function plural(n: number, forms: [string, string, string]): string {
  const rest = n % 100;
  if (rest >= 11 && rest <= 14) return forms[2];
  const one = n % 10;
  return one === 1 ? forms[0] : one >= 2 && one <= 4 ? forms[1] : forms[2];
}

/** 2360 → «Две тысячи триста шестьдесят сом 00 т.»; good up to 999 999 999.99. */
export function amountInWords(amount: number): string {
  const tiyin = Math.round(amount * 100);
  const som = Math.floor(tiyin / 100);
  const millions = Math.floor(som / 1_000_000);
  const thousands = Math.floor(som / 1000) % 1000;
  const words: string[] = [];
  if (millions) words.push(...triplet(millions, false), plural(millions, ["миллион", "миллиона", "миллионов"]));
  if (thousands) words.push(...triplet(thousands, true), plural(thousands, ["тысяча", "тысячи", "тысяч"]));
  words.push(...triplet(som % 1000, false));
  const text = words.join(" ") || "ноль";
  return `${text[0].toUpperCase()}${text.slice(1)} сом ${String(tiyin % 100).padStart(2, "0")} т.`;
}

/** `01 "декабря" 2026 года`, as a Bishkek calendar day. */
export function invoiceDate(date: Date): string {
  const parts = new Intl.DateTimeFormat("ru-RU", {
    timeZone: "Asia/Bishkek",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("day")} "${part("month")}" ${part("year")} года`;
}
