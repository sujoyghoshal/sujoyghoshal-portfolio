import "server-only";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { formatDate } from "./utils";

type InvoiceData = {
  number: string;
  issuedAt: Date;
  currency: "INR" | "USD";
  amount: number;
  seller: { name: string; address: string; email: string; taxId?: string | null; footer?: string | null };
  buyer: { name: string; email: string; company?: string | null; address?: string | null; gstin?: string | null };
  quotation: { number: string; title: string; total: number };
  milestone: { title: string; kind: string };
  payment: { provider: string; providerPaymentId: string | null; paidAt: Date | null; status: string; refundedAmount: number };
};

// Standard PDF fonts are WinAnsi-only, so "₹" can't be drawn; use the ISO code instead.
function money(minor: number, currency: "INR" | "USD") {
  const n = new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(minor / 100);
  return `${currency} ${n}`;
}
const ascii = (s: string) => s.replace(/[^\x20-\x7E]/g, (c) => ({ "–": "-", "—": "-", "’": "'", "‘": "'", "“": '"', "”": '"', "·": "-", "₹": "INR " })[c] ?? "?");

export async function renderInvoicePdf(d: InvoiceData) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Invoice ${d.number}`);
  pdf.setAuthor(d.seller.name);
  const page = pdf.addPage([595.28, 841.89]); // A4
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const black = rgb(0.02, 0.02, 0.02);
  const grey = rgb(0.42, 0.42, 0.45);
  const line = rgb(0.85, 0.85, 0.85);
  const W = page.getWidth();
  const M = 50;
  let y = 790;

  const text = (s: string, x: number, yy: number, o: { size?: number; f?: typeof font; color?: typeof black; right?: boolean } = {}) => {
    const size = o.size ?? 10;
    const f = o.f ?? font;
    const str = ascii(s);
    const w = f.widthOfTextAtSize(str, size);
    page.drawText(str, { x: o.right ? x - w : x, y: yy, size, font: f, color: o.color ?? black });
  };

  // Logo mark
  page.drawRectangle({ x: M, y: y - 6, width: 28, height: 28, color: black });
  text("SG", M + 5, y + 3, { size: 12, f: bold, color: rgb(1, 1, 1) });
  text(d.seller.name.toUpperCase(), M + 38, y + 4, { size: 12, f: bold });
  text("INVOICE", W - M, y + 4, { size: 22, f: bold, right: true });
  y -= 30;
  text(d.number, W - M, y, { size: 10, color: grey, right: true });

  y -= 30;
  text("FROM", M, y, { size: 8, f: bold, color: grey });
  text("BILL TO", 320, y, { size: 8, f: bold, color: grey });
  y -= 14;
  const from = [d.seller.name, ...d.seller.address.split(/\n|, (?=\D)/), d.seller.email, d.seller.taxId ? `Tax ID: ${d.seller.taxId}` : ""].filter(Boolean);
  const to = [d.buyer.name, d.buyer.company ?? "", d.buyer.address ?? "", d.buyer.email, d.buyer.gstin ? `GSTIN: ${d.buyer.gstin}` : ""].filter(Boolean);
  for (let i = 0; i < Math.max(from.length, to.length); i++) {
    if (from[i]) text(from[i], M, y, { f: i === 0 ? bold : font });
    if (to[i]) text(to[i], 320, y, { f: i === 0 ? bold : font });
    y -= 14;
  }

  y -= 16;
  const meta: [string, string][] = [
    ["Issue date", formatDate(d.issuedAt)],
    ["Payment date", formatDate(d.payment.paidAt)],
    ["Quotation", d.quotation.number],
    ["Paid via", `${d.payment.provider}${d.payment.providerPaymentId ? ` (${d.payment.providerPaymentId})` : ""}`],
  ];
  for (const [k, v] of meta) {
    text(k, M, y, { color: grey });
    text(v, M + 110, y);
    y -= 14;
  }

  y -= 20;
  page.drawRectangle({ x: M, y: y - 8, width: W - 2 * M, height: 24, color: rgb(0.96, 0.96, 0.96) });
  text("DESCRIPTION", M + 10, y, { size: 8, f: bold, color: grey });
  text("AMOUNT", W - M - 10, y, { size: 8, f: bold, color: grey, right: true });
  y -= 30;
  text(d.quotation.title, M + 10, y, { f: bold });
  text(money(d.amount, d.currency), W - M - 10, y, { right: true });
  y -= 14;
  text(`${d.milestone.title} (${d.milestone.kind.toLowerCase()} payment)`, M + 10, y, { color: grey });
  y -= 12;
  text(`Project total per quotation: ${money(d.quotation.total, d.currency)}`, M + 10, y, { color: grey, size: 9 });
  y -= 20;
  page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 1, color: line });
  y -= 24;
  text("Total paid", W - M - 160, y, { f: bold, size: 12 });
  text(money(d.amount, d.currency), W - M - 10, y, { f: bold, size: 12, right: true });
  if (d.payment.refundedAmount > 0) {
    y -= 18;
    text("Refunded", W - M - 160, y, { color: grey });
    text(`- ${money(d.payment.refundedAmount, d.currency)}`, W - M - 10, y, { color: grey, right: true });
  }
  y -= 18;
  text("Status", W - M - 160, y, { color: grey });
  text(d.payment.status, W - M - 10, y, { right: true, f: bold });

  text(d.seller.footer || "Thank you for your business.", M, 70, { color: grey });
  text("This is a computer-generated invoice.", M, 56, { color: grey, size: 8 });

  return pdf.save();
}
