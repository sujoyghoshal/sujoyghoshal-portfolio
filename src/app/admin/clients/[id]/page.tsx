import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { StatusBadge } from "@/components/ui/badge";
import { ActionForm } from "@/components/dashboard/action-form";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { updateClient } from "@/app/actions/admin/users";
import { formatDate, formatMoney } from "@/lib/utils";

export default async function AdminClient({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await db.user.findUnique({
    where: { id },
    include: {
      profile: true,
      accounts: { select: { provider: true } },
      inquiries: { orderBy: { createdAt: "desc" } },
      quotations: { orderBy: { createdAt: "desc" } },
      clientProjects: { orderBy: { createdAt: "desc" } },
      payments: { where: { status: { in: ["PAID", "REFUNDED"] } }, orderBy: { paidAt: "desc" } },
    },
  });
  if (!u) notFound();
  const p = u.profile;
  return (
    <>
      <Link href="/admin/clients" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="size-4" /> Clients
      </Link>
      <h1 className="font-display text-3xl font-semibold tracking-tight">{u.name ?? u.email}</h1>
      <p className="mt-1 text-sm text-muted">
        {u.email} · joined {formatDate(u.createdAt)} · {u.emailVerified ? "verified" : "unverified"}
        {u.accounts.length ? ` · ${u.accounts.map((a) => a.provider).join(", ")}` : ""}
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <section className="card p-6 lg:col-span-1">
          <h2 className="mb-4 font-medium">Edit client</h2>
          <ActionForm action={updateClient.bind(null, u.id)}>
            <Field label="Name" name="name">
              <Input id="name" name="name" defaultValue={u.name ?? ""} required />
            </Field>
            <Field label="Phone" name="phone">
              <Input id="phone" name="phone" defaultValue={p?.phone ?? ""} />
            </Field>
            <Field label="Company" name="company">
              <Input id="company" name="company" defaultValue={p?.company ?? ""} />
            </Field>
            <Field label="Country" name="country">
              <Input id="country" name="country" defaultValue={p?.country ?? ""} />
            </Field>
            <Field label="GSTIN" name="gstin">
              <Input id="gstin" name="gstin" defaultValue={p?.gstin ?? ""} />
            </Field>
            <Field label="Address" name="address">
              <Textarea id="address" name="address" defaultValue={p?.address ?? ""} rows={2} />
            </Field>
            <Field label="Role" name="role">
              <Select id="role" name="role" defaultValue={u.role}>
                <option value="CLIENT">Client</option>
                <option value="ADMIN">Admin</option>
              </Select>
            </Field>
            <Checkbox name="disabled" label="Disable account (blocks sign-in)" defaultChecked={u.disabled} />
            <SubmitButton pendingText="Saving…">Save</SubmitButton>
          </ActionForm>
        </section>

        <div className="space-y-6 lg:col-span-2">
          {[
            {
              title: "Inquiries",
              rows: u.inquiries.map((i) => ({ id: i.id, href: `/admin/inquiries/${i.id}`, a: i.reference, b: i.title, c: formatDate(i.createdAt), s: i.status })),
            },
            {
              title: "Quotations",
              rows: u.quotations.map((q) => ({ id: q.id, href: `/admin/quotations/${q.id}`, a: q.number, b: q.title, c: formatMoney(q.total, q.currency), s: q.status })),
            },
            {
              title: "Project history",
              rows: u.clientProjects.map((c) => ({ id: c.id, href: `/admin/work`, a: `${c.progress}%`, b: c.name, c: formatDate(c.startDate), s: c.status })),
            },
            {
              title: "Payments",
              rows: u.payments.map((x) => ({ id: x.id, href: `/admin/payments`, a: x.provider, b: formatMoney(x.amount, x.currency), c: formatDate(x.paidAt), s: x.status })),
            },
          ].map((sec) => (
            <section key={sec.title} className="card">
              <h2 className="border-b border-border px-5 py-4 font-medium">{sec.title}</h2>
              {sec.rows.length ? (
                <ul className="divide-y divide-border text-sm">
                  {sec.rows.map((r) => (
                    <li key={r.id}>
                      <Link href={r.href} className="grid grid-cols-12 items-center gap-3 px-5 py-3 hover:bg-fg/[.02]">
                        <span className="col-span-3 truncate font-mono text-xs text-muted">{r.a}</span>
                        <span className="col-span-5 truncate">{r.b}</span>
                        <span className="col-span-2 text-xs text-muted">{r.c}</span>
                        <span className="col-span-2 text-right">
                          <StatusBadge status={r.s} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-6 text-sm text-muted">None.</p>
              )}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
