import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { requireUserPage } from "@/lib/rbac";
import { db } from "@/lib/db";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { StatusBadge } from "@/components/ui/badge";
import { StatCard } from "@/components/dashboard/stat-card";
import { formatDate, formatMoney } from "@/lib/utils";

export default async function ClientOverview() {
  const user = await requireUserPage();
  const [inquiries, quotes, projects, paid, nextDue, notifications] = await Promise.all([
    db.inquiry.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5 }),
    db.quotation.count({ where: { clientId: user.id, status: "SENT" } }),
    db.clientProject.findMany({ where: { clientId: user.id }, orderBy: { updatedAt: "desc" }, take: 3 }),
    db.payment.groupBy({ by: ["currency"], where: { userId: user.id, status: "PAID" }, _sum: { amount: true } }),
    db.milestone.findFirst({
      where: { status: "PENDING", quotation: { clientId: user.id, status: "ACCEPTED" } },
      orderBy: [{ quotation: { acceptedAt: "asc" } }, { order: "asc" }],
      include: { quotation: true },
    }),
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5 }),
  ]);
  const totalInquiries = await db.inquiry.count({ where: { userId: user.id } });
  const paidLabel = paid.length ? paid.map((p) => formatMoney(p._sum.amount ?? 0, p.currency)).join(" + ") : formatMoney(0);

  return (
    <>
      <PageHeader title={`Hi${user.name ? `, ${user.name.split(" ")[0]}` : ""} 👋`} description="Here's where your projects stand.">
        <Link href="/hire" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-fg px-5 text-sm font-medium text-bg">
          New project request <ArrowUpRight className="size-4" />
        </Link>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Inquiries" value={totalInquiries} href="/dashboard/inquiries" />
        <StatCard label="Quotations awaiting you" value={quotes} href="/dashboard/quotations" />
        <StatCard label="Active projects" value={projects.filter((p) => p.status === "IN_PROGRESS").length} href="/dashboard/projects" />
        <StatCard label="Total paid" value={<span className="text-2xl">{paidLabel}</span>} href="/dashboard/payments" />
      </div>

      {nextDue && (
        <div className="card mt-6 flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs text-muted">Next payment due</p>
            <p className="mt-1 font-medium">
              {nextDue.title} · {nextDue.quotation.title}
            </p>
            <p className="mt-0.5 font-display text-2xl font-semibold">{formatMoney(nextDue.amount, nextDue.quotation.currency)}</p>
          </div>
          <Link href={`/dashboard/quotations/${nextDue.quotationId}`} className="inline-flex h-10 items-center rounded-full bg-fg px-5 text-sm font-medium text-bg">
            Pay now
          </Link>
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="font-medium">Recent inquiries</h2>
            <Link href="/dashboard/inquiries" className="text-xs text-muted hover:text-fg">
              View all
            </Link>
          </div>
          {inquiries.length ? (
            <ul>
              {inquiries.map((i) => (
                <li key={i.id} className="border-b border-border last:border-0">
                  <Link href={`/dashboard/inquiries/${i.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-fg/[.02]">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{i.title}</p>
                      <p className="font-mono text-xs text-muted">
                        {i.reference} · {formatDate(i.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={i.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-5">
              <EmptyState title="No inquiries yet" body="Start a project request and track it here.">
                <Link href="/hire" className="text-sm underline underline-offset-4">
                  Start a request
                </Link>
              </EmptyState>
            </div>
          )}
        </section>
        <section className="card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="font-medium">Notifications</h2>
            <Link href="/dashboard/notifications" className="text-xs text-muted hover:text-fg">
              View all
            </Link>
          </div>
          <ul className="divide-y divide-border">
            {notifications.length ? (
              notifications.map((n) => (
                <li key={n.id} className="px-5 py-3.5">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {!n.readAt && <span className="size-1.5 rounded-full bg-fg" />}
                    {n.title}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">{n.body}</p>
                </li>
              ))
            ) : (
              <li className="px-5 py-8 text-center text-sm text-muted">You&apos;re all caught up.</li>
            )}
          </ul>
        </section>
      </div>
    </>
  );
}
