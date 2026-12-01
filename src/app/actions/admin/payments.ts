"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/rbac";
import { razorpay } from "@/lib/payments/razorpay";
import { stripe } from "@/lib/payments/stripe";
import { markRefunded } from "@/lib/payments/fulfill";
import { notify } from "@/lib/notify";
import { audit } from "@/lib/audit";
import { formatMoney } from "@/lib/utils";
import type { ActionState } from "@/components/dashboard/action-form";

/** Full or partial refund through the provider's API. Amount in major units; blank = remaining balance. */
export async function refundPayment(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const p = await db.payment.findUniqueOrThrow({ where: { id } });
  if (p.status !== "PAID" || !p.providerPaymentId) return { message: "Only paid payments can be refunded." };
  const remaining = p.amount - p.refundedAmount;
  const raw = String(fd.get("amount") ?? "").trim();
  const amount = raw ? Math.round(Number(raw) * 100) : remaining;
  if (!Number.isFinite(amount) || amount <= 0 || amount > remaining) return { message: `Enter an amount up to ${formatMoney(remaining, p.currency)}.` };

  try {
    if (p.provider === "RAZORPAY") {
      const r = await razorpay().payments.refund(p.providerPaymentId, { amount, speed: "normal", notes: { by: admin.email } });
      await markRefunded({ providerPaymentId: p.providerPaymentId }, p.refundedAmount + amount, r.id);
    } else {
      const r = await stripe().refunds.create({ payment_intent: p.providerPaymentId, amount });
      await markRefunded({ providerPaymentId: p.providerPaymentId }, p.refundedAmount + amount, r.id);
    }
  } catch (e) {
    return { message: `Refund failed: ${(e as Error).message}` };
  }
  await notify(p.userId, "Refund issued", `${formatMoney(amount, p.currency)} is on its way back to your original payment method.`, "/dashboard/payments");
  await audit("payment.refund", "payment", id, admin.id, { amount });
  revalidatePath("/admin/payments");
  return { ok: true, message: `Refund of ${formatMoney(amount, p.currency)} submitted.` };
}
