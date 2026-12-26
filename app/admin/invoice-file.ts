import { createPaymentInvoice, downloadInvoice } from "./actions";

function pdfFile(base64: string, name: string): File {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return new File([bytes], name, { type: "application/pdf" });
}

export function saveFile(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  URL.revokeObjectURL(url);
}

export async function fetchPaymentInvoiceFile(
  orderId: number,
  payer: string,
): Promise<{ ok: true; number: number; file: File } | { ok: false; error: string }> {
  const result = await createPaymentInvoice(orderId, payer);
  if (!result.ok) return result;
  return { ok: true, number: result.number, file: pdfFile(result.base64, `schet-${result.number}.pdf`) };
}

export async function fetchInvoiceFile(orderId: number): Promise<File | null> {
  const result = await downloadInvoice(orderId);
  if (!result.ok) return null;
  return pdfFile(result.base64, `nakladnaya-${orderId}.pdf`);
}
