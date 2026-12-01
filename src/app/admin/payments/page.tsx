import Link from "next/link";
import type { PaymentStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { StatusBadge } from "@/components/ui/badge";
import { FilterTabs, Pagination } from "@/components/dashboard/filters";
import { RefundForm } from "@/components/dashboard/refund-form";
import { formatDate, formatMoney } from "@/lib/utils";

const STATUSES: PaymentStatus[] = ["PENDING", "PROCESSING", "PAID", "FAILED", "REFUNDED"];
const PER = 25;

export default async function AdminPayments({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status as PaymentStatus) ? (sp.status as PaymentStatus) : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const where = status ? { status } : {};
  const [rows, total, counts] = await Promise.all([
    db.payment.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PER,
      take: PER,
      include: { user: { select: { id: true, name: true, email: true } }, invoice: true, milestone: { include: { quotation: { select: { id: true, number: true, title: true } } } } },
    }),
    db.payment.count({ where }),
    db.payment.groupBy({ by: ["status"], _count: true }),
  ]);
  return (
    <>
      <PageHeader title="Payments" description="Every checkout attempt and its verified status. Amounts are set server-side from milestones." />
      <FilterTabs
        base="/admin/payments"
        current={status}
        options={[{ value: "", label: "All", count: counts.reduce((s, c) => s + c._count, 0) }, ...STATUSES.map((s) => ({ value: s, label: s.toLowerCase(), count: counts.find((c) => c.status === s)?._count ?? 0 }))]}
      />
      {rows.length ? (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Client</th>
                <th>Quotation / milestone</th>
                <th>Provider</th>
                <th className="text-right">Amount</th>
                <th>Status</th>
                <th>Invoice</th>
                <th>Refund</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className="whitespace-nowrap text-muted">{formatDate(p.paidAt ?? p.createdAt, { hour: "2-digit", minute: "2-digit" })}</td>
                  <td>
                    <Link href={`/admin/clients/${p.user.id}`} className="hover:underline">
                      {p.user.name ?? p.user.email}
                    </Link>
                  </td>
                  <td>
                    <Link href={`/admin/quotations/${p.milestone.quotation.id}`} className="hover:underline">
                      {p.milestone.quotation.title}
                    </Link>
                    <p className="text-xs text-muted">{p.milestone.title}</p>
                  </td>
                  <td>
                    <p>{p.provider}</p>
                    <p className="max-w-36 truncate font-mono text-[10px] text-muted" title={p.providerPaymentId ?? p.providerOrderId}>
                      {p.providerPaymentId ?? p.providerOrderId}
                    </p>
                  </td>
                  <td className="whitespace-nowrap text-right">
                    {formatMoney(p.amount, p.currency)}
                    {p.refundedAmount > 0 && <p className="text-xs text-muted">−{formatMoney(p.refundedAmount, p.currency)}</p>}
                  </td>
                  <td>
                    <StatusBadge status={p.status} />
                    {p.failureReason && <p className="mt-1 max-w-40 text-[11px] text-muted">{p.failureReason}</p>}
                  </td>
                  <td>
                    {p.invoice ? (
                      <a href={`/api/invoices/${p.invoice.id}/pdf`} className="text-xs underline underline-offset-4">
                        {p.invoice.number}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>{p.status === "PAID" && p.refundedAmount < p.amount ? <RefundForm id={p.id} max={(p.amount - p.refundedAmount) / 100} /> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No payments" />
      )}
      <Pagination base="/admin/payments" page={page} pages={Math.ceil(total / PER)} params={{ status }} />
    </>
  );
}
