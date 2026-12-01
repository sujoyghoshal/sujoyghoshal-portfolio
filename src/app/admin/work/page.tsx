import Link from "next/link";
import { db } from "@/lib/db";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { StatusBadge } from "@/components/ui/badge";
import { ActionForm } from "@/components/dashboard/action-form";
import { Field, Input, Select } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { updateClientProject } from "@/app/actions/admin/quotations";
import { formatMoney } from "@/lib/utils";

export default async function AdminWork() {
  const rows = await db.clientProject.findMany({
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
    include: { client: { select: { id: true, name: true, email: true } }, quotation: { include: { milestones: true } } },
  });
  return (
    <>
      <PageHeader title="Client projects" description="Created automatically when a client accepts a quotation. Update status and progress — clients are notified." />
      {rows.length ? (
        <div className="space-y-4">
          {rows.map((p) => {
            const paid = p.quotation.milestones.filter((m) => m.status === "PAID").reduce((s, m) => s + m.amount, 0);
            return (
              <section key={p.id} className="card p-6">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-semibold">{p.name}</h2>
                    <p className="text-sm text-muted">
                      <Link href={`/admin/clients/${p.client.id}`} className="hover:underline">
                        {p.client.name ?? p.client.email}
                      </Link>{" "}
                      ·{" "}
                      <Link href={`/admin/quotations/${p.quotationId}`} className="font-mono text-xs hover:underline">
                        {p.quotation.number}
                      </Link>{" "}
                      · paid {formatMoney(paid, p.quotation.currency)} of {formatMoney(p.quotation.total, p.quotation.currency)}
                    </p>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
                <ActionForm action={updateClientProject.bind(null, p.id)} className="grid items-end gap-4 space-y-0 sm:grid-cols-4">
                  <Field label="Status" name={`status-${p.id}`}>
                    <Select id={`status-${p.id}`} name="status" defaultValue={p.status}>
                      {["NOT_STARTED", "IN_PROGRESS", "ON_HOLD", "COMPLETED", "CANCELLED"].map((s) => (
                        <option key={s} value={s}>
                          {s.replace(/_/g, " ").toLowerCase()}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Progress %" name={`progress-${p.id}`}>
                    <Input id={`progress-${p.id}`} name="progress" type="number" min={0} max={100} defaultValue={p.progress} />
                  </Field>
                  <Field label="Due date" name={`due-${p.id}`}>
                    <Input id={`due-${p.id}`} name="dueDate" type="date" defaultValue={p.dueDate?.toISOString().slice(0, 10)} />
                  </Field>
                  <SubmitButton variant="outline" pendingText="Saving…">
                    Save
                  </SubmitButton>
                </ActionForm>
              </section>
            );
          })}
        </div>
      ) : (
        <EmptyState title="No client projects yet" body="When a client accepts a quotation, the project appears here." />
      )}
    </>
  );
}
