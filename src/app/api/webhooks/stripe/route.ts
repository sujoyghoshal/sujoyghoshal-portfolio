import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/payments/stripe";
import { markPaymentPaid, markRefunded, setPaymentStatus } from "@/lib/payments/fulfill";
import { db } from "@/lib/db";

// Configure in Stripe Dashboard → Developers → Webhooks: URL /api/webhooks/stripe,
// events: checkout.session.completed, checkout.session.async_payment_succeeded,
// checkout.session.async_payment_failed, checkout.session.expired, charge.refunded.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !process.env.STRIPE_SECRET_KEY) return NextResponse.json({ error: "Not configured" }, { status: 400 });
  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(raw, req.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (await db.webhookEvent.findUnique({ where: { id: event.id } })) return NextResponse.json({ ok: true, duplicate: true });

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const s = event.data.object as Stripe.Checkout.Session;
        if (s.payment_status === "paid") {
          await markPaymentPaid({ providerOrderId: s.id, providerPaymentId: String(s.payment_intent), amount: s.amount_total ?? 0, currency: s.currency ?? "" });
        } else {
          await setPaymentStatus(s.id, "PROCESSING");
        }
        break;
      }
      case "checkout.session.async_payment_failed":
        await setPaymentStatus((event.data.object as Stripe.Checkout.Session).id, "FAILED", "Payment failed");
        break;
      case "checkout.session.expired":
        await setPaymentStatus((event.data.object as Stripe.Checkout.Session).id, "FAILED", "Checkout expired");
        break;
      case "charge.refunded": {
        const c = event.data.object as Stripe.Charge;
        if (c.payment_intent) await markRefunded({ providerPaymentId: String(c.payment_intent) }, c.amount_refunded);
        break;
      }
    }
    await db.webhookEvent.create({ data: { id: event.id, provider: "STRIPE", type: event.type } }).catch(() => {});
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[webhook:stripe]", e);
    if ((e as Error).message === "Unknown order") return NextResponse.json({ ok: true, ignored: true });
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}
