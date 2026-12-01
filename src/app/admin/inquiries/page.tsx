import Link from "next/link";
import type { InquiryStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { StatusBadge } from "@/components/ui/badge";
import { FilterTabs, Pagination, SearchBox } from "@/components/dashboard/filters";
import { formatDate, titleCase } from "@/lib/utils";

const STATUSES: InquiryStatus[] = ["NEW", "REVIEWED", "DISCUSSION", "PROPOSAL_SENT", "ACCEPTED", "IN_PROGRESS", "COMPLETED", "REJECTED"];
const PER = 20;

export default async function AdminInquiries({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status as InquiryStatus) ? (sp.status as InquiryStatus) : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const q = sp.q?.trim().slice(0, 100);
  const where: Prisma.InquiryWhereInput = {
    ...(status ? { status } : {}),
    ...(q
      ? { OR: [{ reference: { contains: q, mode: "insensitive" } }, { fullName: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { title: { contains: q, mode: "insensitive" } }] }
      : {}),
  };
  const [rows, total, counts] = await Promise.all([
    db.inquiry.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER }),
    db.inquiry.count({ where }),
    db.inquiry.groupBy({ by: ["status"], _count: true }),
  ]);
  const count = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;

  return (
    <>
      <PageHeader title="Inquiries" description={`${total} ${status ? titleCase(status).toLowerCase() : "total"}`} />
      <FilterTabs
        base="/admin/inquiries"
        current={status}
        params={{ q }}
        options={[{ value: "", label: "All", count: counts.reduce((s, c) => s + c._count, 0) }, ...STATUSES.map((s) => ({ value: s, label: titleCase(s), count: count(s) }))]}
      />
      <SearchBox defaultValue={q} placeholder="Search by ID, name, email or title" hidden={{ status }} />
      {rows.length ? (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Client</th>
                <th>Project</th>
                <th>Budget</th>
                <th>Deadline</th>
                <th>Received</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="font-mono text-xs">
                    <Link href={`/admin/inquiries/${r.id}`} className="hover:underline">
                      {r.reference}
                    </Link>
                  </td>
                  <td>
                    <p className="font-medium">{r.fullName}</p>
                    <p className="text-xs text-muted">{r.email}</p>
                  </td>
                  <td>
                    <Link href={`/admin/inquiries/${r.id}`} className="hover:underline">
                      {r.title}
                    </Link>
                    <p className="text-xs text-muted">{r.category}</p>
                  </td>
                  <td className="whitespace-nowrap text-muted">{r.budget}</td>
                  <td className="whitespace-nowrap text-muted">{formatDate(r.deadline)}</td>
                  <td className="whitespace-nowrap text-muted">{formatDate(r.createdAt)}</td>
                  <td>
                    <StatusBadge status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No inquiries found" />
      )}
      <Pagination base="/admin/inquiries" page={page} pages={Math.ceil(total / PER)} params={{ status, q }} />
    </>
  );
}
