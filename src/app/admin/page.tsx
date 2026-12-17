import Link from "next/link";
import { db } from "@/lib/db";
import { StatusBadge } from "@/components/ui/badge";
import { BarChart, DailyBars, DonutChart, KpiGrid, RevenueAreaChart } from "@/components/dashboard/charts";
import { SERIES } from "@/components/dashboard/palette";
import { formatDate, formatMoney, titleCase } from "@/lib/utils";

/** Start of "today" in India (IST, UTC+5:30), as a UTC instant. */
function startOfTodayIST() {
  const IST = 330 * 60_000;
  const now = new Date(Date.now() + IST);
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - IST);
}

const PAID = { in: ["PAID", "REFUNDED"] as ("PAID" | "REFUNDED")[] };

/** All numbers on this page are live database aggregates. */
export default async function AdminOverview() {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5, 1);
  sixMonthsAgo.setHours(0, 0, 0, 0);
  const today = startOfTodayIST();
  const monthStart = new Date(today);
  monthStart.setUTCDate(1);

  const [
    clientProjects,
    projectStatus,
    clients,
    newClientsThisMonth,
    inquiries,
    newInquiries,
    inquiryStatus,
    revenue,
    todayRevenue,
    todayCount,
    paymentStatus,
    providerSplit,
    recentPayments,
    recentInquiries,
    recentCustomers,
    topPayers,
    monthly,
    signups,
    daily,
    payingCustomers,
  ] = await Promise.all([
    db.clientProject.count(),
    db.clientProject.groupBy({ by: ["status"], _count: { _all: true } }),
    db.user.count({ where: { role: "CLIENT" } }),
    db.user.count({ where: { role: "CLIENT", createdAt: { gte: monthStart } } }),
    db.inquiry.count(),
    db.inquiry.count({ where: { status: "NEW" } }),
    db.inquiry.groupBy({ by: ["status"], _count: { _all: true } }),
    db.payment.groupBy({ by: ["currency"], where: { status: PAID }, _sum: { amount: true, refundedAmount: true } }),
    db.payment.aggregate({ where: { status: PAID, currency: "INR", paidAt: { gte: today } }, _sum: { amount: true, refundedAmount: true } }),
    db.payment.count({ where: { status: PAID, paidAt: { gte: today } } }),
    db.payment.groupBy({ by: ["status"], _count: { _all: true } }),
    db.payment.groupBy({ by: ["provider"], where: { status: PAID, currency: "INR" }, _sum: { amount: true, refundedAmount: true } }),
    db.payment.findMany({ where: { status: { not: "PENDING" } }, orderBy: { updatedAt: "desc" }, take: 6, include: { user: { select: { name: true, email: true } } } }),
    db.inquiry.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    db.user.findMany({ where: { role: "CLIENT" }, orderBy: { createdAt: "desc" }, take: 10, select: { id: true, name: true, email: true, createdAt: true, _count: { select: { payments: true } } } }),
    db.payment.groupBy({ by: ["userId"], where: { status: PAID, currency: "INR" }, _sum: { amount: true }, _count: { _all: true }, orderBy: { _sum: { amount: "desc" } }, take: 8 }),
    db.$queryRaw<{ month: Date; currency: string; total: bigint }[]>`
      SELECT date_trunc('month', "paidAt") AS month, "currency"::text AS currency, SUM("amount" - "refundedAmount") AS total
      FROM "payments" WHERE "paidAt" >= ${sixMonthsAgo} AND "status" IN ('PAID','REFUNDED')
      GROUP BY 1, 2 ORDER BY 1`,
    db.$queryRaw<{ month: Date; n: bigint }[]>`
      SELECT date_trunc('month', "createdAt") AS month, COUNT(*) AS n
      FROM "users" WHERE "createdAt" >= ${sixMonthsAgo} AND "role" = 'CLIENT'
      GROUP BY 1 ORDER BY 1`,
    db.$queryRaw<{ day: string; total: bigint }[]>`
      SELECT to_char(("paidAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS day, SUM("amount" - "refundedAmount") AS total
      FROM "payments" WHERE "paidAt" >= ${new Date(today.getTime() - 59 * 86_400_000)} AND "status" IN ('PAID','REFUNDED') AND "currency" = 'INR'
      GROUP BY 1`,
    db.payment.findMany({ where: { status: PAID, user: { role: "CLIENT" } }, distinct: ["userId"], select: { userId: true } }),
  ]);

  const net = revenue.map((r) => ({ currency: r.currency, amount: (r._sum.amount ?? 0) - (r._sum.refundedAmount ?? 0) }));
  const primary = (net.sort((a, b) => b.amount - a.amount)[0]?.currency ?? "INR") as "INR" | "USD";
  const totalPrimary = net.find((r) => r.currency === primary)?.amount ?? 0;
  const otherCurrencies = net.filter((r) => r.currency !== primary && r.amount);
  const todayNet = (todayRevenue._sum.amount ?? 0) - (todayRevenue._sum.refundedAmount ?? 0);

  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(sixMonthsAgo);
    d.setMonth(d.getMonth() + i);
    return d;
  });
  const sameMonth = (a: Date, b: Date) => a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
  const label = (m: Date) => m.toLocaleString("en-IN", { month: "short" });
  const series = months.map((m) => ({ label: label(m), value: Number(monthly.find((r) => sameMonth(new Date(r.month), m) && r.currency === primary)?.total ?? 0) }));
  const signupSeries = months.map((m) => ({ label: label(m), value: Number(signups.find((r) => sameMonth(new Date(r.month), m))?.n ?? 0) }));
  const thisMonth = series.at(-1)?.value ?? 0;
  const lastMonth = series.at(-2)?.value ?? 0;
  const growth = lastMonth ? Math.round(((thisMonth - lastMonth) / lastMonth) * 100) : null;

  const payerUsers = await db.user.findMany({ where: { id: { in: topPayers.map((p) => p.userId) } }, select: { id: true, name: true, email: true } });
  const top = topPayers.map((p) => {
    const u = payerUsers.find((x) => x.id === p.userId);
    return { id: p.userId, label: u?.name ?? u?.email ?? "—", email: u?.email ?? "", sub: u?.name ? u.email : undefined, value: p._sum.amount ?? 0, payments: p._count._all };
  });

  const count = <T extends string>(rows: { _count: { _all: number } }[], key: (r: never) => T, order: T[]) =>
    order.map((k) => ({ label: titleCase(k), value: (rows as never[]).filter((r) => key(r) === k).reduce((s, r) => s + (r as { _count: { _all: number } })._count._all, 0) }));
  const projectData = count(projectStatus, (r: { status: string }) => r.status, ["IN_PROGRESS", "COMPLETED", "NOT_STARTED", "ON_HOLD", "CANCELLED"]);
  const paymentData = count(paymentStatus, (r: { status: string }) => r.status, ["PAID", "PENDING", "PROCESSING", "FAILED", "REFUNDED"]);
  const inquiryData = count(inquiryStatus, (r: { status: string }) => r.status, ["NEW", "REVIEWED", "DISCUSSION", "PROPOSAL_SENT", "ACCEPTED", "IN_PROGRESS", "COMPLETED", "REJECTED"]);
  const providerData = (["RAZORPAY", "STRIPE"] as const).map((p) => {
    const r = providerSplit.find((x) => x.provider === p);
    return { label: titleCase(p), value: (r?._sum.amount ?? 0) - (r?._sum.refundedAmount ?? 0) };
  });

  // Daily INR income, by IST calendar day.
  const istDay = (offset: number) => new Date(today.getTime() + 330 * 60_000 - offset * 86_400_000).toISOString().slice(0, 10);
  const dayTotal = (offset: number) => Number(daily.find((r) => r.day === istDay(offset))?.total ?? 0);
  const sumDays = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => dayTotal(from + i)).reduce((a, b) => a + b, 0);
  const dailySeries = Array.from({ length: 14 }, (_, i) => {
    const off = 13 - i;
    const d = new Date(istDay(off));
    return { label: off === 0 ? "Today" : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }), value: dayTotal(off) };
  });
  const last7 = sumDays(0, 7);
  const prev7 = sumDays(7, 14);
  const last30 = sumDays(0, 30);
  const prev30 = sumDays(30, 60);
  const dailyAvg30 = last30 / 30;

  const paidCount = paymentData.find((p) => p.label === "Paid")?.value ?? 0;
  const settled = paymentData.filter((p) => p.label !== "Pending" && p.label !== "Processing").reduce((a, p) => a + p.value, 0);
  const converted = inquiryData.filter((d) => ["Accepted", "In Progress", "Completed"].includes(d.label)).reduce((a, d) => a + d.value, 0);

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Revenue dashboard</h1>
          <p className="mt-1 text-sm text-muted">Live numbers from your database · {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}</p>
        </div>
        <Link href="/admin/payments" className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition hover:opacity-90">
          View payments
        </Link>
      </div>

      <KpiGrid
        items={[
          { label: `Today's earnings · ${todayCount} payment${todayCount === 1 ? "" : "s"}`, value: todayNet, kind: "money", currency: "INR", icon: "rupee", tone: 3, href: "/admin/payments", progress: { pct: dailyAvg30 ? (todayNet / (dailyAvg30 * 2)) * 100 : todayNet ? 100 : 0, label: `vs 2× the 30-day daily average (${formatMoney(Math.round(dailyAvg30), "INR")})` } },
          { label: `Total revenue (net${otherCurrencies.length ? ` · + ${otherCurrencies.map((r) => formatMoney(r.amount, r.currency)).join(" · ")}` : ""})`, value: totalPrimary, kind: "money", currency: primary, icon: "wallet", tone: 7, href: "/admin/payments", progress: { pct: settled ? (paidCount / settled) * 100 : 0, label: "Payments that succeeded" } },
          { label: `Customers · ${newClientsThisMonth} new this month`, value: clients, kind: "count", icon: "users", tone: 5, href: "/admin/clients", progress: { pct: clients ? (payingCustomers.length / clients) * 100 : 0, label: `${payingCustomers.length} have paid` } },
          { label: `Inquiries · ${newInquiries} new`, value: inquiries, kind: "count", icon: "inbox", tone: 4, href: "/admin/inquiries", progress: { pct: inquiries ? (converted / inquiries) * 100 : 0, label: "Converted to work" } },
        ]}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <section className="card p-6">
          <h2 className="font-display text-lg font-semibold">Payments</h2>
          <p className="mb-5 text-xs text-muted">All time, by status</p>
          <DonutChart data={paymentData.filter((d) => d.value || ["Paid", "Pending", "Failed"].includes(d.label))} centerLabel="Payments" variant="pie" />
        </section>
        <section className="card p-6">
          <h2 className="font-display text-lg font-semibold">Income amounts</h2>
          <p className="mb-5 text-xs text-muted">Daily, last 14 days (INR)</p>
          <DailyBars
            data={dailySeries}
            currency="INR"
            footer={[
              { label: "Today", value: todayNet, up: todayNet >= dailyAvg30 },
              { label: "Last 7 days", value: last7, up: last7 >= prev7 },
              { label: "Last 30 days", value: last30, up: last30 >= prev30 },
            ]}
          />
        </section>
        <section className="card flex flex-col p-6 lg:col-span-2 xl:col-span-1">
          <h2 className="font-display text-lg font-semibold">Revenue</h2>
          <p className="mt-3 font-display text-3xl font-semibold tracking-tight">{formatMoney(totalPrimary, primary)}</p>
          <p className="text-xs text-muted">
            from {paidCount} paid payment{paidCount === 1 ? "" : "s"}
            {growth !== null && <span className={growth >= 0 ? "ml-2 text-teal" : "ml-2 text-coral"}>{growth >= 0 ? "▲" : "▼"} {Math.abs(growth)}% this month</span>}
          </p>
          <div className="mt-auto pt-4">
            <RevenueAreaChart data={series} currency={primary} />
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="card xl:col-span-2">
          <div className="px-6 pt-6">
            <h2 className="font-display text-lg font-semibold">Top customers</h2>
            <p className="text-xs text-muted">By paid INR revenue, all time</p>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="viz w-full text-sm">
              <thead className="text-left text-xs text-muted">
                <tr>
                  <th className="px-4 py-3 font-normal">No</th>
                  <th className="px-4 py-3 font-normal">Customer</th>
                  <th className="px-4 py-3 font-normal">Payments</th>
                  <th className="px-4 py-3 font-normal">Revenue</th>
                  <th className="px-4 py-3 font-normal">Share of revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {top.map((t, i) => {
                  const share = totalPrimary && primary === "INR" ? Math.round((t.value / totalPrimary) * 100) : 0;
                  return (
                    <tr key={t.id} className="hover:bg-fg/[.02]">
                      <td className="px-4 py-3 font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</td>
                      <td className="px-4 py-3">
                        <Link href={`/admin/clients/${t.id}`} className="font-medium hover:underline">
                          {t.label}
                        </Link>
                        {t.sub && <p className="text-xs text-muted">{t.sub}</p>}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{t.payments}</td>
                      <td className="px-4 py-3 font-mono text-xs">{formatMoney(t.value, "INR")}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="inline-flex items-center gap-2">
                          <span className="h-2 w-20 overflow-hidden rounded-full bg-fg/10">
                            <span className="block h-full rounded-full" style={{ width: `${(t.value / (top[0]?.value || 1)) * 100}%`, background: SERIES[i % SERIES.length] }} />
                          </span>
                          <span className="font-mono text-xs text-muted">{share}%</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {!top.length && (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-muted">
                      No paying customers yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
        <section className="card p-6">
          <h2 className="font-display text-lg font-semibold">Revenue by gateway</h2>
          <p className="mb-5 text-xs text-muted">Net INR</p>
          <DonutChart data={providerData} centerLabel="Net INR revenue" format="money-INR" />
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="card p-6">
          <h2 className="font-display text-lg font-semibold">New customers</h2>
          <p className="mb-5 text-xs text-muted">Sign-ups, last 6 months</p>
          <BarChart data={signupSeries} />
        </section>
        <section className="card p-6">
          <h2 className="font-display text-lg font-semibold">Client projects</h2>
          <p className="mb-5 text-xs text-muted">{clientProjects} total, by status</p>
          <DonutChart data={projectData} centerLabel="Projects" />
        </section>
        <section className="card p-6">
          <h2 className="font-display text-lg font-semibold">Inquiry pipeline</h2>
          <p className="mb-5 text-xs text-muted">{inquiries} total, by stage</p>
          <DonutChart data={inquiryData.filter((d) => d.value)} centerLabel="Inquiries" />
        </section>
      </div>

      <section className="card mt-6">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="font-medium">Latest customers</h2>
          <Link href="/admin/clients" className="text-xs text-muted hover:text-fg">
            View all {clients}
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="px-5 py-3 font-normal">Name</th>
                <th className="px-5 py-3 font-normal">Email</th>
                <th className="px-5 py-3 font-normal">Payments</th>
                <th className="px-5 py-3 font-normal">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recentCustomers.map((c) => (
                <tr key={c.id} className="hover:bg-fg/[.02]">
                  <td className="px-5 py-3">
                    <Link href={`/admin/clients/${c.id}`} className="font-medium hover:underline">
                      {c.name ?? "—"}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-muted">{c.email}</td>
                  <td className="px-5 py-3 font-mono text-xs">{c._count.payments}</td>
                  <td className="px-5 py-3 text-muted">{formatDate(c.createdAt)}</td>
                </tr>
              ))}
              {!recentCustomers.length && (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-muted">
                    No customers yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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
