import { requireUserPage } from "@/lib/rbac";
import { db } from "@/lib/db";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { StatusBadge } from "@/components/ui/badge";
import { formatDate, formatMoney } from "@/lib/utils";

export default async function ClientPayments() {
  const user = await requireUserPage("/dashboard/payments");
  const rows = await db.payment.findMany({
    where: { userId: user.id, OR: [{ status: { in: ["PAID", "PROCESSING", "REFUNDED"] } }, { status: "FAILED", failureReason: { not: "Superseded by a successful payment" } }] },
    orderBy: { createdAt: "desc" },
    include: { invoice: true, milestone: { include: { quotation: { select: { title: true, number: true } } } } },
  });
  return (
    <>
      <PageHeader title="Payments & invoices" description="Your transaction history. Download an invoice for any successful payment." />
      {rows.length ? (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Project / milestone</th>
                <th>Method</th>
                <th className="text-right">Amount</th>
                <th>Status</th>
                <th>Invoice</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className="text-muted">{formatDate(p.paidAt ?? p.createdAt)}</td>
                  <td>
                    <p className="font-medium">{p.milestone.quotation.title}</p>
                    <p className="text-xs text-muted">
                      {p.milestone.title} · {p.milestone.quotation.number}
                    </p>
                  </td>
                  <td className="text-muted">{p.provider === "RAZORPAY" ? "Razorpay" : "Stripe"}</td>
                  <td className="text-right">
                    {formatMoney(p.amount, p.currency)}
                    {p.refundedAmount > 0 && <p className="text-xs text-muted">−{formatMoney(p.refundedAmount, p.currency)} refunded</p>}
                  </td>
                  <td>
                    <StatusBadge status={p.status} />
                    {p.status === "FAILED" && p.failureReason && <p className="mt-1 max-w-48 text-xs text-muted">{p.failureReason}</p>}
                  </td>
                  <td>
                    {p.invoice ? (
                      <a href={`/api/invoices/${p.invoice.id}/pdf`} className="text-sm underline underline-offset-4">
                        {p.invoice.number}
                      </a>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No payments yet" body="When you pay a milestone, it appears here with a downloadable invoice." />
      )}
    </>
  );
}
