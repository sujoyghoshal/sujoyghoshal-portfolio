import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/payments/razorpay";
import { markPaymentPaid, markRefunded, setPaymentStatus } from "@/lib/payments/fulfill";
import { db } from "@/lib/db";

// Configure in Razorpay Dashboard → Webhooks: URL /api/webhooks/razorpay,
// events: payment.captured, payment.failed, refund.processed.
export async function POST(req: Request) {
  const raw = await req.text();
  const sig = req.headers.get("x-razorpay-signature") ?? "";
  if (!verifyWebhookSignature(raw, sig)) return NextResponse.json({ error: "Invalid signature" }, { status: 400 });

  const eventId = req.headers.get("x-razorpay-event-id");
  const event = JSON.parse(raw) as {
    event: string;
    payload: { payment?: { entity: { id: string; order_id: string; amount: number; currency: string; amount_refunded?: number; error_description?: string } }; refund?: { entity: { id: string; payment_id: string; amount: number } } };
  };

  if (eventId) {
    const seen = await db.webhookEvent.findUnique({ where: { id: `rzp_${eventId}` } });
    if (seen) return NextResponse.json({ ok: true, duplicate: true });
  }

  try {
    const p = event.payload.payment?.entity;
    switch (event.event) {
      case "payment.captured":
        if (p) await markPaymentPaid({ providerOrderId: p.order_id, providerPaymentId: p.id, amount: p.amount, currency: p.currency });
        break;
      case "payment.failed":
        if (p) await setPaymentStatus(p.order_id, "FAILED", p.error_description);
        break;
      case "refund.processed": {
        const r = event.payload.refund?.entity;
        if (r) {
          const existing = await db.payment.findUnique({ where: { providerPaymentId: r.payment_id } });
          // Use Razorpay's running total (not +r.amount): refunds started from Admin are already recorded,
          // so adding again would double-count a partial refund.
          const total = typeof p?.amount_refunded === "number" ? p.amount_refunded : Math.max(existing?.refundedAmount ?? 0, r.amount);
          if (existing) await markRefunded({ providerPaymentId: r.payment_id }, Math.min(existing.amount, total), r.id);
        }
        break;
      }
    }
    if (eventId) await db.webhookEvent.create({ data: { id: `rzp_${eventId}`, provider: "RAZORPAY", type: event.event } }).catch(() => {});
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[webhook:razorpay]", e);
    // Unknown order (e.g. payment from another integration) → acknowledge so Razorpay stops retrying.
    if ((e as Error).message === "Unknown order") return NextResponse.json({ ok: true, ignored: true });
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}
