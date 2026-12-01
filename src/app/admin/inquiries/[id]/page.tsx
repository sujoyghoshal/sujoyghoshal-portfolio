import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FilePlus2, Mail, Paperclip, Phone, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { StatusBadge } from "@/components/ui/badge";
import { formatDate, formatMoney, titleCase } from "@/lib/utils";
import { addInquiryNote, deleteInquiryNote, updateInquiryStatus } from "@/app/actions/admin/inquiries";
import { ActionForm, InlineAction } from "@/components/dashboard/action-form";
import { Checkbox, Field, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";

const STATUSES = ["NEW", "REVIEWED", "DISCUSSION", "PROPOSAL_SENT", "ACCEPTED", "IN_PROGRESS", "COMPLETED", "REJECTED"];

export default async function AdminInquiry({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const inq = await db.inquiry.findUnique({
    where: { id },
    include: {
      notes: { orderBy: { createdAt: "desc" } },
      events: { orderBy: { createdAt: "desc" } },
      quotations: { orderBy: { createdAt: "desc" } },
      service: { select: { title: true } },
      user: { select: { id: true, name: true } },
    },
  });
  if (!inq) notFound();

  return (
    <>
      <Link href="/admin/inquiries" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="size-4" /> Inquiries
      </Link>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-muted">{inq.reference}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">{inq.title}</h1>
          <p className="mt-1 text-sm text-muted">
            Received {formatDate(inq.createdAt, { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={inq.status} />
          <Link href={`/admin/quotations/new?inquiry=${inq.id}`} className="inline-flex h-10 items-center gap-2 rounded-full bg-fg px-5 text-sm font-medium text-bg">
            <FilePlus2 className="size-4" /> Create quotation
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-6">
            <h2 className="mb-3 font-medium">Project description</h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{inq.description}</p>
            {inq.attachmentKey && (
              <a href={`/api/attachments/${inq.id}`} className="mt-5 inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm hover:border-fg/40">
                <Paperclip className="size-4" /> {inq.attachmentName} {inq.attachmentSize ? <span className="text-muted">({Math.round(inq.attachmentSize / 1024)} KB)</span> : null}
              </a>
            )}
          </section>

          <section className="card p-6">
            <h2 className="mb-4 font-medium">Update status</h2>
            <ActionForm action={updateInquiryStatus.bind(null, inq.id)} className="grid gap-4 space-y-0 sm:grid-cols-2">
              <Field label="Status" name="status">
                <Select id="status" name="status" defaultValue={inq.status}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {titleCase(s)}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="flex items-end pb-2.5">
                <Checkbox name="notifyClient" label="Email & notify the client" defaultChecked />
              </div>
              <Field label="Message to client (optional)" name="message" className="sm:col-span-2">
                <Textarea id="message" name="message" rows={3} placeholder="e.g. Thanks! We'd love a quick call to go over the requirements." />
              </Field>
              <div className="sm:col-span-2">
                <SubmitButton pendingText="Saving…">Update status</SubmitButton>
              </div>
            </ActionForm>
          </section>

          <section className="card p-6">
            <h2 className="mb-4 font-medium">Internal notes</h2>
            <ActionForm action={addInquiryNote.bind(null, inq.id)} resetOnSuccess>
              <Field label="Add a note (only admins can see this)" name="body">
                <Textarea id="body" name="body" rows={3} required maxLength={5000} />
              </Field>
              <SubmitButton variant="outline" size="sm" pendingText="Adding…">
                Add note
              </SubmitButton>
            </ActionForm>
            <ul className="mt-6 space-y-3">
              {inq.notes.map((n) => (
                <li key={n.id} className="rounded-xl border border-border bg-bg-2/50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="whitespace-pre-wrap text-sm">{n.body}</p>
                    <InlineAction action={deleteInquiryNote.bind(null, n.id, inq.id)} confirm="Delete this note?">
                      <button aria-label="Delete note" className="text-muted hover:text-red-500">
                        <Trash2 className="size-4" />
                      </button>
                    </InlineAction>
                  </div>
                  <p className="mt-2 font-mono text-[11px] text-muted">{formatDate(n.createdAt, { hour: "2-digit", minute: "2-digit" })}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-6 text-sm">
            <h2 className="mb-4 font-medium">Client</h2>
            <p className="font-medium">{inq.fullName}</p>
            {inq.company && <p className="text-muted">{inq.company}</p>}
            <div className="mt-4 space-y-2">
              <a href={`mailto:${inq.email}?subject=${encodeURIComponent(`Re: ${inq.title} (${inq.reference})`)}`} className="flex items-center gap-2 hover:underline">
                <Mail className="size-4 text-muted" /> {inq.email}
              </a>
              <a href={`tel:${inq.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 hover:underline">
                <Phone className="size-4 text-muted" /> {inq.phone}
              </a>
            </div>
            {inq.user ? (
              <Link href={`/admin/clients/${inq.user.id}`} className="mt-4 inline-block text-xs underline underline-offset-4">
                View client account
              </Link>
            ) : (
              <p className="mt-4 text-xs text-muted">Guest — an account is created when you send a quotation.</p>
            )}
          </section>
          <section className="card p-6 text-sm">
            <dl className="space-y-3">
              {[
                ["Category", inq.category],
                ["Service", inq.service?.title ?? "—"],
                ["Budget", inq.budget],
                ["Deadline", formatDate(inq.deadline)],
                ["Contact via", titleCase(inq.contactMethod)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          {inq.quotations.length > 0 && (
            <section className="card p-6">
              <h2 className="mb-3 font-medium">Quotations</h2>
              <ul className="space-y-2 text-sm">
                {inq.quotations.map((q) => (
                  <li key={q.id}>
                    <Link href={`/admin/quotations/${q.id}`} className="flex items-center justify-between gap-2 hover:underline">
                      <span className="font-mono text-xs">{q.number}</span>
                      <span>{formatMoney(q.total, q.currency)}</span>
                      <StatusBadge status={q.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="card p-6">
            <h2 className="mb-4 font-medium">History</h2>
            <ol className="space-y-3 text-sm">
              {inq.events.map((e) => (
                <li key={e.id}>
                  <StatusBadge status={e.status} />
                  {e.message && <p className="mt-1 text-xs text-muted">{e.message}</p>}
                  <p className="mt-0.5 font-mono text-[11px] text-muted">{formatDate(e.createdAt, { hour: "2-digit", minute: "2-digit" })}</p>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </>
  );
}
