import "server-only";
import type { PaymentStatus } from "@prisma/client";
import { db } from "../db";
import { invoiceNumber } from "../ids";
import { formatMoney } from "../utils";
import { notify, notifyAdmins } from "../notify";
import { paymentReceiptEmail } from "../emails";
import { audit } from "../audit";

/**
 * Marks a payment as PAID exactly once (safe to call from both the client-verify path and webhooks).
 * Verifies the provider-reported amount/currency match what we stored server-side.
 */
export async function markPaymentPaid(opts: {
  providerOrderId: string;
  providerPaymentId: string;
  amount: number;
  currency: string;
}) {
  const result = await db.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { providerOrderId: opts.providerOrderId },
      include: { milestone: { include: { quotation: true } } },
    });
    if (!payment) throw new Error("Unknown order");
    if (payment.status === "PAID" || payment.status === "REFUNDED") return { payment, created: false as const };

    if (payment.amount !== opts.amount || payment.currency !== opts.currency.toUpperCase()) {
      // Commit the flag (don't throw inside the transaction, or it would roll back).
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED", providerPaymentId: opts.providerPaymentId, failureReason: `Amount mismatch: expected ${payment.amount} ${payment.currency}, got ${opts.amount} ${opts.currency.toUpperCase()}` },
      });
      return { payment, created: false as const, mismatch: true as const };
    }

    // The milestone was already paid by ANOTHER payment (e.g. two tabs): record the money, flag it for refund,
    // and don't mark the milestone or create a second invoice.
    if (payment.milestone.status === "PAID") {
      const dup = await tx.payment.updateMany({
        where: { id: payment.id, status: { in: ["PENDING", "PROCESSING", "FAILED"] } },
        data: { status: "PAID", providerPaymentId: opts.providerPaymentId, paidAt: new Date(), failureReason: "Duplicate payment: milestone was already paid. Refund required." },
      });
      return { payment, created: false as const, duplicate: dup.count === 1 };
    }

    // Conditional update guards against concurrent webhook + verify calls.
    const updated = await tx.payment.updateMany({
      where: { id: payment.id, status: { in: ["PENDING", "PROCESSING", "FAILED"] } },
      data: { status: "PAID", providerPaymentId: opts.providerPaymentId, paidAt: new Date(), failureReason: null },
    });
    if (updated.count === 0) return { payment, created: false as const };

    await tx.milestone.update({ where: { id: payment.milestoneId }, data: { status: "PAID", paidAt: new Date() } });
    // Abandoned checkout attempts for the same milestone are closed out.
    await tx.payment.updateMany({
      where: { milestoneId: payment.milestoneId, status: "PENDING", id: { not: payment.id } },
      data: { status: "FAILED", failureReason: "Superseded by a successful payment" },
    });
    const invoice = await tx.invoice.create({
      data: { number: invoiceNumber(), paymentId: payment.id, userId: payment.userId, amount: payment.amount, currency: payment.currency },
    });

    const quotation = payment.milestone.quotation;
    const remaining = await tx.milestone.count({ where: { quotationId: quotation.id, status: "PENDING" } });
    await tx.clientProject.updateMany({
      where: { quotationId: quotation.id, status: "NOT_STARTED" },
      data: { status: "IN_PROGRESS", startDate: new Date() },
    });
    if (quotation.inquiryId && payment.milestone.kind === "ADVANCE") {
      const inq = await tx.inquiry.findUnique({ where: { id: quotation.inquiryId }, select: { status: true } });
      if (inq && ["ACCEPTED", "PROPOSAL_SENT", "DISCUSSION", "REVIEWED", "NEW"].includes(inq.status)) {
        await tx.inquiry.update({ where: { id: quotation.inquiryId }, data: { status: "IN_PROGRESS" } });
        await tx.inquiryEvent.create({ data: { inquiryId: quotation.inquiryId, status: "IN_PROGRESS", message: "Advance payment received — work has started." } });
      }
    }
    return { payment, invoice, remaining, created: true as const };
  });

  if ("mismatch" in result && result.mismatch) {
    await notifyAdmins("⚠ Payment amount mismatch", `Order ${opts.providerOrderId} reported ${opts.amount} ${opts.currency}. Review before refunding or fulfilling.`, "/admin/payments?status=FAILED");
    await audit("payment.amount_mismatch", "payment", result.payment.id, null, { reported: opts.amount, currency: opts.currency });
  }
  if ("duplicate" in result && result.duplicate) {
    const label = formatMoney(result.payment.amount, result.payment.currency);
    await notifyAdmins("⚠ Duplicate payment — refund needed", `${label} via ${result.payment.provider} for a milestone that was already paid. Refund it from Admin → Payments.`, "/admin/payments");
    await audit("payment.duplicate", "payment", result.payment.id, null, { provider: result.payment.provider });
  }
  if (result.created) {
    const user = await db.user.findUnique({ where: { id: result.payment.userId }, select: { email: true } });
    const label = formatMoney(result.payment.amount, result.payment.currency);
    await notify(result.payment.userId, "Payment received", `${label} — invoice ${result.invoice.number}`, "/dashboard/payments");
    await notifyAdmins("Payment received", `${label} via ${result.payment.provider}`, "/admin/payments");
    if (user) await paymentReceiptEmail(user.email, label, result.invoice.number, result.invoice.id);
    await audit("payment.paid", "payment", result.payment.id, null, { provider: result.payment.provider });
  }
  return result;
}

export async function setPaymentStatus(providerOrderId: string, status: PaymentStatus, reason?: string) {
  await db.payment.updateMany({
    where: { providerOrderId, status: { notIn: ["PAID", "REFUNDED"] } },
    data: { status, failureReason: reason ?? null },
  });
}

export async function markRefunded(where: { providerPaymentId: string }, refundedAmount: number, refundId?: string) {
  const p = await db.payment.findUnique({ where });
  if (!p) return;
  const full = refundedAmount >= p.amount;
  await db.payment.update({
    where: { id: p.id },
    data: { refundedAmount, providerRefundId: refundId ?? p.providerRefundId, status: full ? "REFUNDED" : p.status },
  });
  if (full) await db.milestone.update({ where: { id: p.milestoneId }, data: { status: "PENDING", paidAt: null } });
}
