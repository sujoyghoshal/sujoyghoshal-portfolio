import { NextResponse } from "next/server";
import { requireUser } from "@/lib/rbac";
import { assertSameOrigin, jsonError, PaymentError } from "@/lib/api";
import { razorpay, verifyCheckoutSignature } from "@/lib/payments/razorpay";
import { markPaymentPaid } from "@/lib/payments/fulfill";
import { db } from "@/lib/db";

/**
 * Called by the browser after Razorpay Checkout succeeds.
 * 1) verify the HMAC signature, 2) re-fetch the payment from Razorpay's API and check amount/status,
 * 3) mark paid (idempotent — the webhook may have already done it).
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const body = (await req.json()) as { razorpay_order_id?: string; razorpay_payment_id?: string; razorpay_signature?: string };
    const orderId = String(body.razorpay_order_id ?? "");
    const paymentId = String(body.razorpay_payment_id ?? "");
    const signature = String(body.razorpay_signature ?? "");

    const payment = await db.payment.findUnique({ where: { providerOrderId: orderId } });
    if (!payment || payment.userId !== user.id) throw new PaymentError("Payment not found.");
    if (!verifyCheckoutSignature(orderId, paymentId, signature)) {
      await db.payment.update({ where: { id: payment.id }, data: { status: "FAILED", failureReason: "Signature verification failed" } });
      throw new PaymentError("Payment verification failed.");
    }

    let rp = await razorpay().payments.fetch(paymentId);
    if (rp.order_id !== orderId) throw new PaymentError("Payment does not belong to this order.");
    if (rp.status === "authorized") {
      // Auto-capture is recommended in the Razorpay dashboard; capture here as a fallback.
      // If Razorpay auto-captured at the same moment, capture() fails; re-check instead of erroring.
      try {
        await razorpay().payments.capture(paymentId, Number(rp.amount), rp.currency);
      } catch {
        rp = await razorpay().payments.fetch(paymentId);
        if (rp.status !== "captured") throw new PaymentError("Payment could not be captured yet. We'll update you shortly.");
      }
    } else if (rp.status !== "captured") {
      await db.payment.update({ where: { id: payment.id }, data: { status: "PROCESSING", providerPaymentId: paymentId } });
      return NextResponse.json({ status: "PROCESSING" });
    }
    const r = await markPaymentPaid({ providerOrderId: orderId, providerPaymentId: paymentId, amount: Number(rp.amount), currency: rp.currency });
    if ("mismatch" in r && r.mismatch) throw new PaymentError("Payment amount didn't match — we've flagged it and will contact you.");
    return NextResponse.json({ status: "PAID" });
  } catch (e) {
    return jsonError(e);
  }
}
