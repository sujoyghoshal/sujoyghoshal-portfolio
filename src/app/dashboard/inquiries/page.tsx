import Link from "next/link";
import { requireUserPage } from "@/lib/rbac";
import { db } from "@/lib/db";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { StatusBadge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

export default async function ClientInquiries() {
  const user = await requireUserPage("/dashboard/inquiries");
  const rows = await db.inquiry.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <PageHeader title="Inquiries" description="Every project request you've sent, with its current status.">
        <Link href="/hire" className="inline-flex h-10 items-center rounded-full bg-fg px-5 text-sm font-medium text-bg">
          New request
        </Link>
      </PageHeader>
      {rows.length ? (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Inquiry ID</th>
                <th>Project</th>
                <th>Budget</th>
                <th>Submitted</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="font-mono text-xs">
                    <Link href={`/dashboard/inquiries/${r.id}`} className="underline-offset-4 hover:underline">
                      {r.reference}
                    </Link>
                  </td>
                  <td>
                    <Link href={`/dashboard/inquiries/${r.id}`} className="font-medium hover:underline">
                      {r.title}
                    </Link>
                    <p className="text-xs text-muted">{r.category}</p>
                  </td>
                  <td className="text-muted">{r.budget}</td>
                  <td className="text-muted">{formatDate(r.createdAt)}</td>
                  <td>
                    <StatusBadge status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No inquiries yet" body="Inquiries you submit while signed in — or from your verified email — appear here." />
      )}
    </>
  );
}
