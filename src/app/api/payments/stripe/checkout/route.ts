import { NextResponse } from "next/server";
import { requireUser } from "@/lib/rbac";
import { assertSameOrigin, jsonError } from "@/lib/api";
import { payableMilestone } from "@/lib/payments/checkout";
import { stripe } from "@/lib/payments/stripe";
import { rateLimit } from "@/lib/rate-limit";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    await rateLimit(`pay:${user.id}`, 20, 600);
    const { milestoneId } = (await req.json()) as { milestoneId?: string };
    const m = await payableMilestone(user.id, String(milestoneId ?? ""), "STRIPE");

    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      customer_email: user.email,
      client_reference_id: user.id,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: m.quotation.currency.toLowerCase(),
            unit_amount: m.amount, // from DB
            product_data: { name: `${m.quotation.title} — ${m.title}`, description: `Quotation ${m.quotation.number}` },
          },
        },
      ],
      metadata: { milestoneId: m.id, quotationId: m.quotationId, userId: user.id },
      payment_intent_data: { metadata: { milestoneId: m.id, userId: user.id } },
      success_url: `${env.siteUrl}/dashboard/payments/return?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.siteUrl}/dashboard/quotations/${m.quotationId}?cancelled=1`,
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60,
    });
    await db.payment.create({
      data: { userId: user.id, milestoneId: m.id, provider: "STRIPE", providerOrderId: session.id, amount: m.amount, currency: m.quotation.currency },
    });
    return NextResponse.json({ url: session.url });
  } catch (e) {
    return jsonError(e);
  }
}
