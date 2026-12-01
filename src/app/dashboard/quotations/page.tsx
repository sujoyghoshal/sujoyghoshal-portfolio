import Link from "next/link";
import { requireUserPage } from "@/lib/rbac";
import { db } from "@/lib/db";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { StatusBadge } from "@/components/ui/badge";
import { formatDate, formatMoney } from "@/lib/utils";

export default async function ClientQuotations() {
  const user = await requireUserPage("/dashboard/quotations");
  const rows = await db.quotation.findMany({
    where: { clientId: user.id, status: { not: "DRAFT" } },
    orderBy: { createdAt: "desc" },
    include: { milestones: { select: { status: true } } },
  });
  return (
    <>
      <PageHeader title="Quotations" description="Review scope and payment schedules, accept, and pay." />
      {rows.length ? (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Number</th>
                <th>Project</th>
                <th>Total</th>
                <th>Paid milestones</th>
                <th>Valid until</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((q) => (
                <tr key={q.id}>
                  <td className="font-mono text-xs">{q.number}</td>
                  <td>
                    <Link href={`/dashboard/quotations/${q.id}`} className="font-medium hover:underline">
                      {q.title}
                    </Link>
                  </td>
                  <td>{formatMoney(q.total, q.currency)}</td>
                  <td className="text-muted">
                    {q.milestones.filter((m) => m.status === "PAID").length} / {q.milestones.length}
                  </td>
                  <td className="text-muted">{formatDate(q.validUntil)}</td>
                  <td>
                    <StatusBadge status={q.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No quotations yet" body="Once we've reviewed your inquiry, your quotation will appear here." />
      )}
    </>
  );
}
