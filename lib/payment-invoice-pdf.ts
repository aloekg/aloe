import "server-only";
import { createPdf } from "@/lib/invoice";
import { amountInWords, invoiceDate, type PaymentLine, type Seller } from "@/lib/payment-invoice";

export type PaymentInvoiceData = {
  number: number;
  date: Date;
  seller: Seller;
  payer: string;
  lines: PaymentLine[];
  total: number;
};

const PAGE_BOTTOM = 780;
const LEFT = 40;
const COLUMNS = [
  { title: "№", width: 25, align: "right" },
  { title: "Наименование", width: 220, align: "left" },
  { title: "Ед. измер.", width: 55, align: "left" },
  { title: "Кол-во", width: 45, align: "right" },
  { title: "Цена за ед. (сом)", width: 90, align: "right" },
  { title: "Сумма (сом)", width: 80, align: "right" },
] as const;
const RIGHT = LEFT + COLUMNS.reduce((acc, c) => acc + c.width, 0);

export async function generatePaymentInvoicePdf(data: PaymentInvoiceData): Promise<Buffer> {
  const { doc, done } = createPdf();
  const { seller } = data;

  doc.font("Bold").fontSize(12).fillColor("#000");
  doc.text(`Счет на оплату № ${data.number} от ${invoiceDate(data.date)}`);
  doc.text(`${seller.name} ИНН ${seller.inn}`);
  doc.text(`Рас/счет ${seller.account} ${seller.bank} БИК ${seller.bik}`);
  doc.text(`Кому ${data.payer}`);
  doc.moveDown(1.5);

  let y = doc.y;
  const row = (cells: string[], bold = false) => {
    doc.font(bold ? "Bold" : "Regular").fontSize(9);
    const height = Math.max(...cells.map((c, i) => doc.heightOfString(c, { width: COLUMNS[i].width - 8 }))) + 8;
    if (y + height > PAGE_BOTTOM) {
      doc.addPage();
      y = doc.page.margins.top;
    }
    let x = LEFT;
    cells.forEach((cell, i) => {
      const { width, align } = COLUMNS[i];
      doc.rect(x, y, width, height).lineWidth(0.5).strokeColor("#000").stroke();
      doc.text(cell, x + 4, y + 4, { width: width - 8, align });
      x += width;
    });
    y += height;
  };

  row(
    COLUMNS.map((c) => c.title),
    true,
  );
  data.lines.forEach((line, i) =>
    row([String(i + 1), line.name, "шт.", String(line.quantity), String(line.price), String(line.sum)]),
  );

  // Total, amount in words and signature stay together.
  if (y + 100 > PAGE_BOTTOM) {
    doc.addPage();
    y = doc.page.margins.top;
  }
  const last = COLUMNS[5].width;
  const label = COLUMNS[4].width;
  doc.font("Bold").fontSize(10);
  doc
    .rect(RIGHT - last - label, y, label, 20)
    .rect(RIGHT - last, y, last, 20)
    .stroke();
  doc.text("Итого:", RIGHT - last - label + 4, y + 5, { width: label - 8 });
  doc.text(String(data.total), RIGHT - last + 4, y + 5, { width: last - 8, align: "right" });

  doc.fontSize(11).text(`Всего к оплате: ${amountInWords(data.total)}`, LEFT, y + 44, { width: RIGHT - LEFT });
  doc.moveDown(0.3).text(`${seller.name}        ___________________`);

  doc.end();
  return done;
}
