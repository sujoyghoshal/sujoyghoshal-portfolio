/**
 * Server-side pricing. The browser NEVER supplies amounts that are charged:
 * quotations are computed here from line items, and payments are created from
 * the stored milestone amount only.
 */
export type ItemInput = { description: string; quantity: number; unitPrice: number /* major units */ };
export type MilestoneInput = { title: string; kind: "ADVANCE" | "MILESTONE" | "FINAL"; percent: number; dueDate: Date | null };

export function computeQuotation(items: ItemInput[], taxPercent: number) {
  const lineItems = items.map((it, i) => {
    const unitPrice = Math.round(it.unitPrice * 100);
    return { description: it.description, quantity: it.quantity, unitPrice, amount: unitPrice * it.quantity, order: i };
  });
  const subtotal = lineItems.reduce((s, it) => s + it.amount, 0);
  const tax = Math.round((subtotal * taxPercent) / 100);
  return { lineItems, subtotal, tax, total: subtotal + tax };
}

/** Splits `total` into milestones by percent. Percents must sum to 100; rounding remainder goes to the last one. */
export function splitMilestones(total: number, milestones: MilestoneInput[]) {
  const sum = milestones.reduce((s, m) => s + m.percent, 0);
  if (sum !== 100) throw new Error(`Payment schedule must add up to 100% (currently ${sum}%).`);
  if (total <= 0) throw new Error("Quotation total must be greater than zero.");
  let allocated = 0;
  return milestones.map((m, i) => {
    const amount = i === milestones.length - 1 ? total - allocated : Math.floor((total * m.percent) / 100);
    allocated += amount;
    return { title: m.title, kind: m.kind, amount, dueDate: m.dueDate, order: i };
  });
}

/** Provider minimums (smallest unit): Razorpay ₹1, Stripe $0.50. */
export const MIN_CHARGE = { INR: 100, USD: 50 } as const;
