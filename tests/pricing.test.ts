import { describe, it, expect } from "vitest";
import { computeQuotation, splitMilestones } from "../src/lib/pricing";

describe("computeQuotation", () => {
  it("computes subtotal, tax and total in minor units", () => {
    const q = computeQuotation(
      [
        { description: "Design", quantity: 1, unitPrice: 15000 },
        { description: "API", quantity: 2, unitPrice: 12500.5 },
      ],
      18,
    );
    expect(q.subtotal).toBe(1500000 + 2 * 1250050);
    expect(q.tax).toBe(Math.round(q.subtotal * 0.18));
    expect(q.total).toBe(q.subtotal + q.tax);
  });
});

describe("splitMilestones", () => {
  it("always sums exactly to the total", () => {
    const parts = splitMilestones(1000001, [
      { title: "Advance", kind: "ADVANCE", percent: 33, dueDate: null },
      { title: "Beta", kind: "MILESTONE", percent: 33, dueDate: null },
      { title: "Final", kind: "FINAL", percent: 34, dueDate: null },
    ]);
    expect(parts.reduce((s, p) => s + p.amount, 0)).toBe(1000001);
  });
  it("rejects schedules that do not add to 100%", () => {
    expect(() => splitMilestones(1000, [{ title: "A", kind: "ADVANCE", percent: 50, dueDate: null }])).toThrow();
  });
});
