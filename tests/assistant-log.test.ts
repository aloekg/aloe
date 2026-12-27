import { describe, expect, it } from "vitest";
import { countMissing, groupChats, logEntry, maskContacts } from "@/lib/assistant-log";
import { WHATSAPP_NUMBER } from "@/lib/constants";

const CHAT = "0b0e6f0c-1111-4222-8333-944455566677";
const product = (id: number) => ({ id, name: `Товар ${id}`, price: 100, image_url: "" });

describe("maskContacts", () => {
  it("cuts phones and emails", () => {
    expect(maskContacts("мой номер +996 (555) 12-34-56")).toBe("мой номер [номер]");
    expect(maskContacts("0555123456 или a.b@mail.kg.")).toBe("[номер] или [почта].");
  });

  it("leaves the shop's number", () => {
    expect(maskContacts(`Напишите в WhatsApp ${WHATSAPP_NUMBER}`)).toBe(`Напишите в WhatsApp ${WHATSAPP_NUMBER}`);
  });

  it("leaves prices, volumes and list quantities", () => {
    const text = "порошок до 1500 сом\nмыло 2\n3 кг 2 шт\n100\n200\n300";
    expect(maskContacts(text)).toBe(text);
  });
});

describe("logEntry", () => {
  it("records nothing without a chat id of ours", () => {
    expect(logEntry("abc", "вопрос", { ok: false, error: "нет" })).toBeNull();
    expect(logEntry(undefined, "вопрос", { ok: false, error: "нет" })).toBeNull();
  });

  it("keeps what a list did not find", () => {
    const entry = logEntry(CHAT, "мыло\nкорм", {
      ok: true,
      answer: "Вот что подобрал",
      products: [],
      askManager: false,
      lines: [
        { text: "мыло", quantity: 1, products: [product(1), product(2)] },
        { text: "корм", quantity: 1, products: [] },
      ],
    });
    expect(entry).toMatchObject({ kind: "list", products: ["Товар 1"], missing: ["корм"], failed: false });
  });

  it("keeps an error as the answer", () => {
    expect(logEntry(CHAT, "вопрос", { ok: false, error: "Не получилось" })).toMatchObject({
      kind: "question",
      answer: "Не получилось",
      failed: true,
      ask_manager: false,
    });
  });
});

describe("reading the log", () => {
  it("shows the latest conversation first, each from its start", () => {
    const rows = [
      { id: 3, chat_id: "b" },
      { id: 2, chat_id: "a" },
      { id: 1, chat_id: "b" },
    ];
    expect(groupChats(rows).map((c) => c.map((r) => r.id))).toEqual([[1, 3], [2]]);
  });

  it("counts missing lines whatever their case", () => {
    expect(countMissing([{ missing: ["Корм", "соль"] }, { missing: ["корм "] }])).toEqual([
      { text: "корм", times: 2 },
      { text: "соль", times: 1 },
    ]);
  });
});
