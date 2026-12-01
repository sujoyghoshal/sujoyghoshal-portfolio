import { NextResponse } from "next/server";
import { requireUser } from "@/lib/rbac";
import { assertSameOrigin, jsonError } from "@/lib/api";
import { db } from "@/lib/db";

/** Browser reports a failed/dismissed checkout. Only ever moves PENDING → FAILED for the caller's own order. */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { orderId, reason } = (await req.json()) as { orderId?: string; reason?: string };
    await db.payment.updateMany({
      where: { providerOrderId: String(orderId ?? ""), userId: user.id, status: "PENDING" },
      data: { status: "FAILED", failureReason: String(reason ?? "Checkout failed").slice(0, 200) },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return jsonError(e);
  }
}
