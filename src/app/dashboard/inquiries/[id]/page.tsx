import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Paperclip } from "lucide-react";
import { requireUserPage } from "@/lib/rbac";
import { db } from "@/lib/db";
import { StatusBadge } from "@/components/ui/badge";
import { formatDate, formatMoney, titleCase } from "@/lib/utils";

export default async function ClientInquiry({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUserPage(`/dashboard/inquiries/${id}`);
  const inq = await db.inquiry.findFirst({
    where: { id, userId: user.id },
    include: { events: { orderBy: { createdAt: "asc" } }, quotations: { where: { status: { not: "DRAFT" } }, orderBy: { createdAt: "desc" } } },
  });
  if (!inq) notFound();
  return (
    <>
      <Link href="/dashboard/inquiries" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="size-4" /> Inquiries
      </Link>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-muted">{inq.reference}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">{inq.title}</h1>
        </div>
        <StatusBadge status={inq.status} />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-6">
            <h2 className="mb-3 font-medium">Description</h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{inq.description}</p>
            {inq.attachmentKey && (
              <a href={`/api/attachments/${inq.id}`} className="mt-5 inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm">
                <Paperclip className="size-4" /> {inq.attachmentName}
              </a>
            )}
          </section>
          {inq.quotations.length > 0 && (
            <section className="card p-6">
              <h2 className="mb-4 font-medium">Quotations</h2>
              <ul className="space-y-2">
                {inq.quotations.map((q) => (
                  <li key={q.id}>
                    <Link href={`/dashboard/quotations/${q.id}`} className="flex items-center justify-between rounded-xl border border-border px-4 py-3 hover:border-fg/30">
                      <span>
                        <span className="font-medium">{q.title}</span>
                        <span className="ml-2 font-mono text-xs text-muted">{q.number}</span>
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="text-sm">{formatMoney(q.total, q.currency)}</span>
                        <StatusBadge status={q.status} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className="space-y-6">
          <section className="card p-6 text-sm">
            <dl className="space-y-3">
              {[
                ["Category", inq.category],
                ["Budget", inq.budget],
                ["Deadline", formatDate(inq.deadline)],
                ["Preferred contact", titleCase(inq.contactMethod)],
                ["Submitted", formatDate(inq.createdAt)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="card p-6">
            <h2 className="mb-4 font-medium">Timeline</h2>
            <ol className="relative space-y-5 border-l border-border pl-5">
              {inq.events.map((e) => (
                <li key={e.id} className="relative">
                  <span className="absolute -left-[25px] top-1 size-2.5 rounded-full border-2 border-bg bg-fg" />
                  <StatusBadge status={e.status} />
                  {e.message && <p className="mt-1.5 text-sm text-muted">{e.message}</p>}
                  <p className="mt-1 font-mono text-[11px] text-muted">{formatDate(e.createdAt, { hour: "2-digit", minute: "2-digit" })}</p>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </>
  );
}
