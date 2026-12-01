import Link from "next/link";
import { db } from "@/lib/db";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { StatusBadge } from "@/components/ui/badge";
import { formatDate, formatMoney } from "@/lib/utils";

export default async function AdminQuotations() {
  const rows = await db.quotation.findMany({ orderBy: { createdAt: "desc" }, include: { client: { select: { name: true, email: true } }, milestones: { select: { status: true } } }, take: 200 });
  return (
    <>
      <PageHeader title="Quotations" description="Create quotations from inquiries, send them, and track acceptance and payments.">
        <Link href="/admin/quotations/new" className="inline-flex h-10 items-center rounded-full bg-fg px-5 text-sm font-medium text-bg">
          New quotation
        </Link>
      </PageHeader>
      {rows.length ? (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Number</th>
                <th>Client</th>
                <th>Title</th>
                <th className="text-right">Total</th>
                <th>Paid</th>
                <th>Created</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((q) => (
                <tr key={q.id}>
                  <td className="font-mono text-xs">
                    <Link href={`/admin/quotations/${q.id}`} className="hover:underline">
                      {q.number}
                    </Link>
                  </td>
                  <td>{q.client.name ?? q.client.email}</td>
                  <td>
                    <Link href={`/admin/quotations/${q.id}`} className="hover:underline">
                      {q.title}
                    </Link>
                  </td>
                  <td className="text-right">{formatMoney(q.total, q.currency)}</td>
                  <td className="text-muted">
                    {q.milestones.filter((m) => m.status === "PAID").length}/{q.milestones.length}
                  </td>
                  <td className="text-muted">{formatDate(q.createdAt)}</td>
                  <td>
                    <StatusBadge status={q.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No quotations yet" body="Open an inquiry and click “Create quotation”." />
      )}
    </>
  );
}
