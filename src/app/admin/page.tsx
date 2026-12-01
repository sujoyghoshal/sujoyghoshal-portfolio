import Link from "next/link";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui/misc";
import { StatusBadge } from "@/components/ui/badge";
import { StatCard } from "@/components/dashboard/stat-card";
import { formatDate, formatMoney } from "@/lib/utils";

/** All numbers on this page are live database aggregates. */
export default async function AdminOverview() {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5, 1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [clientProjects, completed, pending, clients, inquiries, newInquiries, revenue, recentPayments, recentInquiries, monthly] = await Promise.all([
    db.clientProject.count(),
    db.clientProject.count({ where: { status: "COMPLETED" } }),
    db.clientProject.count({ where: { status: { in: ["NOT_STARTED", "IN_PROGRESS", "ON_HOLD"] } } }),
    db.user.count({ where: { role: "CLIENT" } }),
    db.inquiry.count(),
    db.inquiry.count({ where: { status: "NEW" } }),
    db.payment.groupBy({ by: ["currency"], where: { status: { in: ["PAID", "REFUNDED"] } }, _sum: { amount: true, refundedAmount: true } }),
    db.payment.findMany({ where: { status: { not: "PENDING" } }, orderBy: { updatedAt: "desc" }, take: 6, include: { user: { select: { name: true, email: true } } } }),
    db.inquiry.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    db.$queryRaw<{ month: Date; currency: string; total: bigint }[]>`
      SELECT date_trunc('month', "paidAt") AS month, "currency"::text AS currency, SUM("amount" - "refundedAmount") AS total
      FROM "payments" WHERE "paidAt" >= ${sixMonthsAgo} AND "status" IN ('PAID','REFUNDED')
      GROUP BY 1, 2 ORDER BY 1`,
  ]);

  const net = revenue.map((r) => ({ currency: r.currency, amount: (r._sum.amount ?? 0) - (r._sum.refundedAmount ?? 0) }));
  const revenueLabel = net.length ? net.map((r) => formatMoney(r.amount, r.currency)).join(" · ") : formatMoney(0);

  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(sixMonthsAgo);
    d.setMonth(d.getMonth() + i);
    return d;
  });
  const primary = (net.sort((a, b) => b.amount - a.amount)[0]?.currency ?? "INR") as "INR" | "USD";
  const series = months.map((m) => {
    const row = monthly.find((r) => new Date(r.month).getMonth() === m.getMonth() && new Date(r.month).getFullYear() === m.getFullYear() && r.currency === primary);
    return { label: m.toLocaleString("en-IN", { month: "short" }), value: Number(row?.total ?? 0) };
  });
  const max = Math.max(1, ...series.map((s) => s.value));

  return (
    <>
      <PageHeader title="Overview" description="Live numbers from your database." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total revenue (net of refunds)" value={<span className="text-2xl">{revenueLabel}</span>} href="/admin/payments" />
        <StatCard label="Total inquiries" value={inquiries} hint={`${newInquiries} new`} href="/admin/inquiries" />
        <StatCard label="Total clients" value={clients} href="/admin/clients" />
        <StatCard label="Client projects" value={clientProjects} hint={`${completed} completed · ${pending} pending`} href="/admin/work" />
      </div>

      <section className="card mt-6 p-6">
        <div className="mb-6 flex items-baseline justify-between">
          <h2 className="font-medium">Revenue · last 6 months</h2>
          <span className="font-mono text-xs text-muted">{primary}</span>
        </div>
        <div className="flex h-44 items-end gap-3" role="img" aria-label={`Monthly revenue: ${series.map((s) => `${s.label} ${formatMoney(s.value, primary)}`).join(", ")}`}>
          {series.map((s) => (
            <div key={s.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <span className="font-mono text-[10px] text-muted">{s.value ? formatMoney(s.value, primary) : ""}</span>
              <div className="w-full max-w-14 rounded-t-md bg-fg/80 transition-all" style={{ height: `${Math.max(2, (s.value / max) * 100)}%`, opacity: s.value ? 1 : 0.15 }} />
              <span className="text-xs text-muted">{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="font-medium">Recent inquiries</h2>
            <Link href="/admin/inquiries" className="text-xs text-muted hover:text-fg">
              View all
            </Link>
          </div>
          <ul className="divide-y divide-border">
            {recentInquiries.map((i) => (
              <li key={i.id}>
                <Link href={`/admin/inquiries/${i.id}`} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-fg/[.02]">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{i.title}</p>
                    <p className="truncate text-xs text-muted">
                      {i.fullName} · {i.budget} · {formatDate(i.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={i.status} />
                </Link>
              </li>
            ))}
            {!recentInquiries.length && <li className="px-5 py-10 text-center text-sm text-muted">No inquiries yet.</li>}
          </ul>
        </section>
        <section className="card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="font-medium">Recent transactions</h2>
            <Link href="/admin/payments" className="text-xs text-muted hover:text-fg">
              View all
            </Link>
          </div>
          <ul className="divide-y divide-border">
            {recentPayments.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{p.user.name ?? p.user.email}</p>
                  <p className="text-xs text-muted">
                    {p.provider} · {formatDate(p.paidAt ?? p.updatedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm">{formatMoney(p.amount, p.currency)}</span>
                  <StatusBadge status={p.status} />
                </div>
              </li>
            ))}
            {!recentPayments.length && <li className="px-5 py-10 text-center text-sm text-muted">No transactions yet.</li>}
          </ul>
        </section>
      </div>
    </>
  );
}
