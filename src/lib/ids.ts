import { randomBytes, createHash } from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

export function randomCode(len = 6) {
  const bytes = randomBytes(len);
  let out = "";
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

function yymm(d = new Date()) {
  return `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** e.g. SG-2612-7F3K9Q */
export const inquiryReference = () => `SG-${yymm()}-${randomCode(6)}`;
export const quotationNumber = () => `QT-${yymm()}-${randomCode(5)}`;
export const invoiceNumber = () => `INV-${yymm()}-${randomCode(6)}`;

export function randomToken() {
  return randomBytes(32).toString("base64url");
}

export function sha256(s: string) {
  return createHash("sha256").update(s).digest("hex");
}
