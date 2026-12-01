import { db } from "@/lib/db";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { Pagination } from "@/components/dashboard/filters";
import { formatDate } from "@/lib/utils";

const PER = 50;

export default async function Activity({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const [rows, total] = await Promise.all([
    db.activityLog.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER, include: { actor: { select: { email: true } } } }),
    db.activityLog.count(),
  ]);
  return (
    <>
      <PageHeader title="Activity log" description="Audit trail of sensitive actions. IPs are stored as salted hashes only." />
      {rows.length ? (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>When</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Actor</th>
                <th>IP hash</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap text-muted">{formatDate(r.createdAt, { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</td>
                  <td className="font-mono text-xs">{r.action}</td>
                  <td className="font-mono text-xs text-muted">
                    {r.entity}
                    {r.entityId ? `:${r.entityId.slice(0, 10)}` : ""}
                  </td>
                  <td className="text-muted">{r.actor?.email ?? "system / guest"}</td>
                  <td className="font-mono text-[11px] text-muted">{r.ipHash?.slice(0, 10) ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No activity yet" />
      )}
      <Pagination base="/admin/activity" page={page} pages={Math.ceil(total / PER)} />
    </>
  );
}
