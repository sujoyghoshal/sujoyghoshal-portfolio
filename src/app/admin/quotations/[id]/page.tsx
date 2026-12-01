import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Send } from "lucide-react";
import { db } from "@/lib/db";
import { StatusBadge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/misc";
import { InlineAction } from "@/components/dashboard/action-form";
import { SubmitButton } from "@/components/ui/submit-button";
import { deleteQuotation, expireQuotation, sendQuotation } from "@/app/actions/admin/quotations";
import { formatDate, formatMoney } from "@/lib/utils";

export default async function AdminQuotation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const q = await db.quotation.findUnique({
    where: { id },
    include: {
      client: { select: { id: true, name: true, email: true } },
      inquiry: { select: { id: true, reference: true } },
      items: { orderBy: { order: "asc" } },
      milestones: { orderBy: { order: "asc" }, include: { payments: { orderBy: { createdAt: "desc" }, include: { invoice: true } } } },
      clientProject: true,
    },
  });
  if (!q) notFound();
  const hasPayments = q.milestones.some((m) => m.payments.length > 0);

  return (
    <>
      <Link href="/admin/quotations" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="size-4" /> Quotations
      </Link>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-muted">{q.number}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">{q.title}</h1>
          <p className="mt-1 text-sm text-muted">
            For{" "}
            <Link href={`/admin/clients/${q.client.id}`} className="underline underline-offset-4">
              {q.client.name ?? q.client.email}
            </Link>
            {q.inquiry && (
              <>
                {" "}
                · inquiry{" "}
                <Link href={`/admin/inquiries/${q.inquiry.id}`} className="font-mono underline underline-offset-4">
                  {q.inquiry.reference}
                </Link>
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={q.status} />
          {(q.status === "DRAFT" || q.status === "SENT") && (
            <InlineAction action={sendQuotation.bind(null, q.id)} confirm={q.status === "SENT" ? "Re-send this quotation to the client?" : "Send this quotation to the client?"}>
              <SubmitButton size="sm" pendingText="Sending…">
                <Send /> {q.status === "SENT" ? "Re-send" : "Send to client"}
              </SubmitButton>
            </InlineAction>
          )}
          {(q.status === "DRAFT" || q.status === "SENT") && (
            <InlineAction action={expireQuotation.bind(null, q.id)} confirm="Mark this quotation as expired?">
              <SubmitButton size="sm" variant="outline">
                Mark expired
              </SubmitButton>
            </InlineAction>
          )}
          {!hasPayments && (
            <InlineAction action={deleteQuotation.bind(null, q.id)} confirm="Delete this quotation permanently?">
              <SubmitButton size="sm" variant="ghost" className="text-red-500">
                Delete
              </SubmitButton>
            </InlineAction>
          )}
        </div>
      </div>

      {q.status === "DRAFT" && (
        <div className="mb-6">
          <Alert tone="info">This is a draft — the client can&apos;t see it until you send it.</Alert>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-6">
            <h2 className="mb-3 font-medium">Scope</h2>
            <p className="whitespace-pre-wrap text-sm text-muted">{q.scope}</p>
          </section>
          <section className="card overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th className="text-right">Qty</th>
                  <th className="text-right">Unit</th>
                  <th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {q.items.map((it) => (
                  <tr key={it.id}>
                    <td>{it.description}</td>
                    <td className="text-right">{it.quantity}</td>
                    <td className="text-right">{formatMoney(it.unitPrice, q.currency)}</td>
                    <td className="text-right">{formatMoney(it.amount, q.currency)}</td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={3} className="text-right text-muted">
                    Subtotal{q.taxPercent ? ` + ${q.taxPercent}% tax` : ""}
                  </td>
                  <td className="text-right font-semibold">{formatMoney(q.total, q.currency)}</td>
                </tr>
              </tbody>
            </table>
          </section>
        </div>
        <aside className="space-y-6">
          <section className="card p-6">
            <h2 className="mb-4 font-medium">Milestones & payments</h2>
            <ol className="space-y-3">
              {q.milestones.map((m) => (
                <li key={m.id} className="rounded-xl border border-border p-4 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="font-medium">{m.title}</span>
                    <span>{formatMoney(m.amount, q.currency)}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <StatusBadge status={m.status} />
                    <span className="text-xs text-muted">{m.dueDate ? `Due ${formatDate(m.dueDate)}` : ""}</span>
                  </div>
                  {m.payments.length > 0 && (
                    <ul className="mt-3 space-y-1 border-t border-border pt-3 text-xs text-muted">
                      {m.payments.slice(0, 4).map((p) => (
                        <li key={p.id} className="flex justify-between gap-2">
                          <span>
                            {p.provider} · {formatDate(p.createdAt)}
                          </span>
                          <span className="flex items-center gap-2">
                            {p.invoice && (
                              <a href={`/api/invoices/${p.invoice.id}/pdf`} className="underline">
                                {p.invoice.number}
                              </a>
                            )}
                            <StatusBadge status={p.status} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ol>
          </section>
          {q.clientProject && (
            <section className="card p-6 text-sm">
              <h2 className="mb-2 font-medium">Client project</h2>
              <div className="flex items-center justify-between">
                <span>{q.clientProject.progress}% complete</span>
                <StatusBadge status={q.clientProject.status} />
              </div>
              <Link href="/admin/work" className="mt-3 inline-block text-xs underline underline-offset-4">
                Manage project
              </Link>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
