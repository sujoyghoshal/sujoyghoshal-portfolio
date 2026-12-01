import { NextResponse } from "next/server";
import { requireUser } from "@/lib/rbac";
import { assertSameOrigin, jsonError } from "@/lib/api";
import { payableMilestone } from "@/lib/payments/checkout";
import { razorpay } from "@/lib/payments/razorpay";
import { rateLimit } from "@/lib/rate-limit";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    await rateLimit(`pay:${user.id}`, 20, 600);
    const { milestoneId } = (await req.json()) as { milestoneId?: string };
    const m = await payableMilestone(user.id, String(milestoneId ?? ""), "RAZORPAY");

    const order = await razorpay().orders.create({
      amount: m.amount, // from DB, in paise
      currency: m.quotation.currency,
      receipt: `${m.quotation.number}-${m.order + 1}`.slice(0, 40),
      notes: { milestoneId: m.id, quotationId: m.quotationId, userId: user.id },
    });
    await db.payment.create({
      data: { userId: user.id, milestoneId: m.id, provider: "RAZORPAY", providerOrderId: order.id, amount: m.amount, currency: m.quotation.currency },
    });
    const { general } = await getSettings();
    return NextResponse.json({
      keyId: process.env.RAZORPAY_KEY_ID,
      orderId: order.id,
      amount: m.amount,
      currency: m.quotation.currency,
      name: general.brandName,
      description: `${m.quotation.title} — ${m.title}`,
      prefill: { name: user.name ?? "", email: user.email },
    });
  } catch (e) {
    return jsonError(e);
  }
}
