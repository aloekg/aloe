import { describe, expect, it } from "vitest";
import { amountInWords, invoiceDate, paymentLines, sellerFromEnv } from "@/lib/payment-invoice";

describe("amountInWords", () => {
  it("matches the shop's paper invoices", () => {
    expect(amountInWords(2360)).toBe("Две тысячи триста шестьдесят сом 00 т.");
    expect(amountInWords(1728)).toBe("Одна тысяча семьсот двадцать восемь сом 00 т.");
    expect(amountInWords(8630)).toBe("Восемь тысяч шестьсот тридцать сом 00 т.");
  });

  it("handles teens, millions, tiyin and zero", () => {
    expect(amountInWords(11_012.5)).toBe("Одиннадцать тысяч двенадцать сом 50 т.");
    expect(amountInWords(2_000_001)).toBe("Два миллиона один сом 00 т.");
    expect(amountInWords(0)).toBe("Ноль сом 00 т.");
  });
});

describe("paymentLines", () => {
  it("adds delivery as a line only when it is charged", () => {
    const items = [{ name: "Марля", price: 40, quantity: 20 }];
    expect(paymentLines(items, 0)).toEqual({
      lines: [{ name: "Марля", price: 40, quantity: 20, sum: 800 }],
      total: 800,
    });
    expect(paymentLines(items, 200).total).toBe(1000);
    expect(paymentLines(items, 200).lines[1].name).toBe("Доставка");
  });
});

describe("invoiceDate", () => {
  it("uses the Bishkek day", () => {
    expect(invoiceDate(new Date("2026-11-30T20:00:00Z"))).toBe('01 "декабря" 2026 года');
  });
});

describe("sellerFromEnv", () => {
  it("needs every field", () => {
    expect(sellerFromEnv({ INVOICE_SELLER_NAME: "ИП" })).toBeNull();
  });
});
