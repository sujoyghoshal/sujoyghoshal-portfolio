import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { requireUserPage } from "@/lib/rbac";
import { db } from "@/lib/db";
import { StatusBadge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/misc";
import { formatDate, formatMoney } from "@/lib/utils";
import { acceptQuotation, declineQuotation } from "@/app/actions/client";
import { PayButton } from "@/components/dashboard/pay-button";
import { InlineAction } from "@/components/dashboard/action-form";
import { SubmitButton } from "@/components/ui/submit-button";
import { availableProviders } from "@/lib/payments/checkout";

export default async function ClientQuotation({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cancelled?: string }> }) {
  const { id } = await params;
  const { cancelled } = await searchParams;
  const user = await requireUserPage(`/dashboard/quotations/${id}`);
  const q = await db.quotation.findFirst({
    where: { id, clientId: user.id, status: { not: "DRAFT" } },
    include: { items: { orderBy: { order: "asc" } }, milestones: { orderBy: { order: "asc" }, include: { payments: { where: { status: "PAID" }, include: { invoice: true } } } } },
  });
  if (!q) notFound();
  const providers = await availableProviders(q.currency);
  const nextPending = q.milestones.find((m) => m.status === "PENDING");
  const tax = q.total - q.subtotal;

  return (
    <>
      <Link href="/dashboard/quotations" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="size-4" /> Quotations
      </Link>
      {cancelled && (
        <div className="mb-6">
          <Alert tone="warn">Checkout was cancelled — no payment was taken.</Alert>
        </div>
      )}
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-muted">{q.number}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">{q.title}</h1>
          <p className="mt-1 text-sm text-muted">
            Issued {formatDate(q.sentAt ?? q.createdAt)}
            {q.validUntil ? ` · valid until ${formatDate(q.validUntil)}` : ""}
          </p>
        </div>
        <StatusBadge status={q.status} />
      </div>

      {q.status === "SENT" && (
        <div className="card mb-6 flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <p className="font-medium">Ready to get started?</p>
            <p className="text-sm text-muted">Accepting confirms the scope and payment schedule below.</p>
          </div>
          <div className="flex gap-2">
            <InlineAction action={declineQuotation.bind(null, q.id)} confirm="Decline this quotation?">
              <SubmitButton variant="outline">Decline</SubmitButton>
            </InlineAction>
            <InlineAction action={acceptQuotation.bind(null, q.id)}>
              <SubmitButton pendingText="Accepting…">
                <Check /> Accept quotation
              </SubmitButton>
            </InlineAction>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-6">
            <h2 className="mb-3 font-medium">Scope</h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{q.scope}</p>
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
              </tbody>
              <tfoot className="text-sm">
                <tr>
                  <td colSpan={3} className="px-4 pt-4 text-right text-muted">Subtotal</td>
                  <td className="px-4 pt-4 text-right">{formatMoney(q.subtotal, q.currency)}</td>
                </tr>
                {q.taxPercent > 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-1 text-right text-muted">Tax ({q.taxPercent}%)</td>
                    <td className="px-4 py-1 text-right">{formatMoney(tax, q.currency)}</td>
                  </tr>
                )}
                <tr>
                  <td colSpan={3} className="px-4 pb-4 pt-1 text-right font-medium">Total</td>
                  <td className="px-4 pb-4 pt-1 text-right font-display text-lg font-semibold">{formatMoney(q.total, q.currency)}</td>
                </tr>
              </tfoot>
            </table>
          </section>
        </div>

        <aside className="card h-fit p-6">
          <h2 className="mb-5 font-medium">Payment schedule</h2>
          <ol className="space-y-4">
            {q.milestones.map((m) => {
              const paid = m.payments[0];
              return (
                <li key={m.id} className="rounded-xl border border-border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium">{m.title}</p>
                      <p className="text-xs capitalize text-muted">
                        {m.kind.toLowerCase()} {m.dueDate ? `· due ${formatDate(m.dueDate)}` : ""}
                      </p>
                    </div>
                    <p className="font-medium">{formatMoney(m.amount, q.currency)}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <StatusBadge status={m.status} />
                    {m.status === "PAID" && paid?.invoice && (
                      <a href={`/api/invoices/${paid.invoice.id}/pdf`} className="text-xs underline underline-offset-4">
                        Invoice {paid.invoice.number}
                      </a>
                    )}
                  </div>
                  {q.status === "ACCEPTED" && nextPending?.id === m.id && (
                    <div className="mt-4 border-t border-border pt-4">
                      <PayButton milestoneId={m.id} providers={providers} label={`Pay ${formatMoney(m.amount, q.currency)}`} />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="mt-5 text-xs text-muted">Payments are processed securely by Razorpay or Stripe. We never see or store your card details.</p>
        </aside>
      </div>
    </>
  );
}
