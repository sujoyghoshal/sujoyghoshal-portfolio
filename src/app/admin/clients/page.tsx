import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { Pagination, SearchBox } from "@/components/dashboard/filters";
import { formatDate } from "@/lib/utils";

const PER = 25;

export default async function AdminClients({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 100);
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.UserWhereInput = q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } : {};
  const [rows, total] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PER,
      take: PER,
      include: { profile: { select: { company: true } }, _count: { select: { inquiries: true, quotations: true, payments: { where: { status: "PAID" } } } } },
    }),
    db.user.count({ where }),
  ]);
  return (
    <>
      <PageHeader title="Clients" description={`${total} accounts`} />
      <SearchBox defaultValue={q} placeholder="Search by name or email" />
      {rows.length ? (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Company</th>
                <th>Inquiries</th>
                <th>Quotations</th>
                <th>Payments</th>
                <th>Joined</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id}>
                  <td>
                    <Link href={`/admin/clients/${u.id}`} className="font-medium hover:underline">
                      {u.name ?? "—"}
                    </Link>
                    <p className="text-xs text-muted">{u.email}</p>
                  </td>
                  <td className="text-muted">{u.profile?.company ?? "—"}</td>
                  <td>{u._count.inquiries}</td>
                  <td>{u._count.quotations}</td>
                  <td>{u._count.payments}</td>
                  <td className="text-muted">{formatDate(u.createdAt)}</td>
                  <td className="space-x-1">
                    {u.role === "ADMIN" && <Badge tone="solid">Admin</Badge>}
                    {u.disabled ? <Badge tone="red">Disabled</Badge> : u.emailVerified ? <Badge tone="green">Verified</Badge> : <Badge tone="amber">Unverified</Badge>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No clients found" />
      )}
      <Pagination base="/admin/clients" page={page} pages={Math.ceil(total / PER)} params={{ q }} />
    </>
  );
}
