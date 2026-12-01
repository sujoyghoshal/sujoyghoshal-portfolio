import Link from "next/link";
import { requireUserPage } from "@/lib/rbac";
import { db } from "@/lib/db";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { StatusBadge } from "@/components/ui/badge";
import { formatDate, formatMoney } from "@/lib/utils";

export default async function ClientProjects() {
  const user = await requireUserPage("/dashboard/projects");
  const rows = await db.clientProject.findMany({
    where: { clientId: user.id },
    orderBy: { createdAt: "desc" },
    include: { quotation: { include: { milestones: true } } },
  });
  return (
    <>
      <PageHeader title="Projects" description="Status and progress of your active and completed projects." />
      {rows.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((p) => {
            const paid = p.quotation.milestones.filter((m) => m.status === "PAID").reduce((s, m) => s + m.amount, 0);
            return (
              <Link key={p.id} href={`/dashboard/quotations/${p.quotationId}`} className="card block p-6 transition hover:border-fg/30">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-lg font-semibold">{p.name}</h2>
                  <StatusBadge status={p.status} />
                </div>
                <div className="mt-5">
                  <div className="mb-1.5 flex justify-between text-xs text-muted">
                    <span>Progress</span>
                    <span>{p.progress}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-fg/10">
                    <div className="h-full rounded-full bg-fg" style={{ width: `${p.progress}%` }} />
                  </div>
                </div>
                <dl className="mt-5 grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <dt className="text-muted">Started</dt>
                    <dd className="mt-0.5">{formatDate(p.startDate)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Due</dt>
                    <dd className="mt-0.5">{formatDate(p.dueDate)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Paid</dt>
                    <dd className="mt-0.5">
                      {formatMoney(paid, p.quotation.currency)} / {formatMoney(p.quotation.total, p.quotation.currency)}
                    </dd>
                  </div>
                </dl>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState title="No projects yet" body="A project is created when you accept a quotation." />
      )}
    </>
  );
}
