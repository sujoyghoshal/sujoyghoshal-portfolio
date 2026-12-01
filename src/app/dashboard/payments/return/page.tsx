import Link from "next/link";
import { CheckCircle2, Clock } from "lucide-react";
import { requireUserPage } from "@/lib/rbac";
import { db } from "@/lib/db";
import { stripe } from "@/lib/payments/stripe";
import { markPaymentPaid } from "@/lib/payments/fulfill";
import { formatMoney } from "@/lib/utils";

/** Stripe success_url. We confirm with Stripe's API server-side — the query string alone proves nothing. */
export default async function StripeReturn({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams;
  const user = await requireUserPage("/dashboard/payments");
  const payment = session_id ? await db.payment.findUnique({ where: { providerOrderId: session_id } }) : null;
  let status: "PAID" | "PROCESSING" | "UNKNOWN" = "UNKNOWN";

  if (payment && payment.userId === user.id && process.env.STRIPE_SECRET_KEY) {
    if (payment.status === "PAID") status = "PAID";
    else {
      const s = await stripe().checkout.sessions.retrieve(session_id!);
      if (s.payment_status === "paid") {
        await markPaymentPaid({ providerOrderId: s.id, providerPaymentId: String(s.payment_intent), amount: s.amount_total ?? 0, currency: s.currency ?? "" });
        status = "PAID";
      } else status = "PROCESSING";
    }
  }

  return (
    <div className="card mx-auto max-w-lg p-10 text-center">
      {status === "PAID" ? <CheckCircle2 className="mx-auto size-12" strokeWidth={1.4} /> : <Clock className="mx-auto size-12" strokeWidth={1.4} />}
      <h1 className="mt-6 font-display text-2xl font-semibold">
        {status === "PAID" ? "Payment successful" : status === "PROCESSING" ? "Payment processing" : "We couldn't find that payment"}
      </h1>
      <p className="mt-2 text-sm text-muted">
        {status === "PAID" && payment
          ? `${formatMoney(payment.amount, payment.currency)} received. Your invoice is ready.`
          : status === "PROCESSING"
            ? "Your bank is confirming the payment. We'll notify you as soon as it completes."
            : "If you were charged, it will appear in your payments shortly."}
      </p>
      <Link href="/dashboard/payments" className="mt-8 inline-flex h-11 items-center rounded-full bg-fg px-6 text-sm font-medium text-bg">
        View payments
      </Link>
    </div>
  );
}
