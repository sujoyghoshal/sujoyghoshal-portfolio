"use client";
import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { ActionForm } from "./action-form";
import { createQuotation } from "@/app/actions/admin/quotations";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/utils";

type Item = { description: string; quantity: number; unitPrice: number };
type MS = { title: string; kind: "ADVANCE" | "MILESTONE" | "FINAL"; percent: number; dueDate: string };

/**
 * The preview here is for convenience only — the server recomputes every amount from the line items.
 */
export function QuotationBuilder({
  clients,
  inquiry,
}: {
  clients: { id: string; label: string }[];
  inquiry?: { id: string; title: string; description: string; clientId: string | null; clientLabel: string; currency: "INR" | "USD" };
}) {
  const [clientId, setClientId] = useState(inquiry?.clientId ?? "");
  const [title, setTitle] = useState(inquiry?.title ?? "");
  const [scope, setScope] = useState(inquiry?.description ?? "");
  const [currency, setCurrency] = useState<"INR" | "USD">(inquiry?.currency ?? "INR");
  const [taxPercent, setTax] = useState(0);
  const [validUntil, setValid] = useState(new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10));
  const [items, setItems] = useState<Item[]>([{ description: "", quantity: 1, unitPrice: 0 }]);
  const [ms, setMs] = useState<MS[]>([
    { title: "Advance payment", kind: "ADVANCE", percent: 40, dueDate: "" },
    { title: "Beta delivery", kind: "MILESTONE", percent: 30, dueDate: "" },
    { title: "Final delivery", kind: "FINAL", percent: 30, dueDate: "" },
  ]);

  const subtotal = useMemo(() => items.reduce((s, i) => s + Math.round(i.unitPrice * 100) * i.quantity, 0), [items]);
  const total = subtotal + Math.round((subtotal * taxPercent) / 100);
  const pctSum = ms.reduce((s, m) => s + m.percent, 0);
  const payload = JSON.stringify({ inquiryId: inquiry?.id, clientId: clientId || undefined, title, scope, currency, taxPercent, validUntil, items, milestones: ms });

  const upd = <T,>(arr: T[], i: number, patch: Partial<T>) => arr.map((x, j) => (j === i ? { ...x, ...patch } : x));

  return (
    <ActionForm action={createQuotation}>
      <input type="hidden" name="payload" value={payload} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card grid gap-4 p-6 sm:grid-cols-2">
            {inquiry && !inquiry.clientId ? (
              <Field label="Client" name="client" hint="A client account will be created for this email when you save.">
                <Input id="client" value={inquiry.clientLabel} disabled readOnly />
              </Field>
            ) : (
              <Field label="Client" name="clientId">
                <Select id="clientId" value={clientId} onChange={(e) => setClientId(e.target.value)} required>
                  <option value="">Choose client…</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
            <Field label="Title" name="title">
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </Field>
            <Field label="Scope of work" name="scope" className="sm:col-span-2">
              <Textarea id="scope" value={scope} onChange={(e) => setScope(e.target.value)} rows={6} required />
            </Field>
            <Field label="Currency" name="currency" hint="INR → Razorpay · USD → Stripe">
              <Select id="currency" value={currency} onChange={(e) => setCurrency(e.target.value as "INR" | "USD")}>
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Tax %" name="tax">
                <Input id="tax" type="number" min={0} max={40} value={taxPercent} onChange={(e) => setTax(Number(e.target.value) || 0)} />
              </Field>
              <Field label="Valid until" name="validUntil">
                <Input id="validUntil" type="date" value={validUntil} onChange={(e) => setValid(e.target.value)} />
              </Field>
            </div>
          </section>

          <section className="card p-6">
            <h2 className="mb-4 font-medium">Line items</h2>
            <div className="space-y-3">
              {items.map((it, i) => (
                <div key={i} className="grid grid-cols-12 items-end gap-2">
                  <div className="col-span-12 sm:col-span-6">
                    <Input aria-label="Description" placeholder="Description" value={it.description} onChange={(e) => setItems(upd(items, i, { description: e.target.value }))} required />
                  </div>
                  <div className="col-span-3 sm:col-span-2">
                    <Input aria-label="Quantity" type="number" min={1} value={it.quantity} onChange={(e) => setItems(upd(items, i, { quantity: Math.max(1, Number(e.target.value) || 1) }))} />
                  </div>
                  <div className="col-span-7 sm:col-span-3">
                    <Input aria-label="Unit price" type="number" min={0} step="0.01" placeholder="Unit price" value={it.unitPrice || ""} onChange={(e) => setItems(upd(items, i, { unitPrice: Number(e.target.value) || 0 }))} />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Button type="button" variant="ghost" size="icon" aria-label="Remove item" disabled={items.length === 1} onClick={() => setItems(items.filter((_, j) => j !== i))}>
                      <Trash2 />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => setItems([...items, { description: "", quantity: 1, unitPrice: 0 }])}>
              <Plus /> Add item
            </Button>
          </section>

          <section className="card p-6">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="font-medium">Payment schedule</h2>
              <span className={`font-mono text-xs ${pctSum === 100 ? "text-muted" : "text-red-500"}`}>{pctSum}% / 100%</span>
            </div>
            <div className="space-y-3">
              {ms.map((m, i) => (
                <div key={i} className="grid grid-cols-12 items-end gap-2">
                  <div className="col-span-12 sm:col-span-4">
                    <Input aria-label="Milestone title" value={m.title} onChange={(e) => setMs(upd(ms, i, { title: e.target.value }))} required />
                  </div>
                  <div className="col-span-5 sm:col-span-3">
                    <Select aria-label="Type" value={m.kind} onChange={(e) => setMs(upd(ms, i, { kind: e.target.value as MS["kind"] }))}>
                      <option value="ADVANCE">Advance</option>
                      <option value="MILESTONE">Milestone</option>
                      <option value="FINAL">Final</option>
                    </Select>
                  </div>
                  <div className="col-span-3 sm:col-span-2">
                    <Input aria-label="Percent" type="number" min={1} max={100} value={m.percent} onChange={(e) => setMs(upd(ms, i, { percent: Number(e.target.value) || 0 }))} />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <Input aria-label="Due date" type="date" value={m.dueDate} onChange={(e) => setMs(upd(ms, i, { dueDate: e.target.value }))} />
                  </div>
                  <div className="col-span-12 sm:col-span-1">
                    <Button type="button" variant="ghost" size="icon" aria-label="Remove milestone" disabled={ms.length === 1} onClick={() => setMs(ms.filter((_, j) => j !== i))}>
                      <Trash2 />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => setMs([...ms, { title: "Milestone", kind: "MILESTONE", percent: 0, dueDate: "" }])}>
              <Plus /> Add milestone
            </Button>
          </section>
        </div>

        <aside className="card h-fit space-y-3 p-6 text-sm lg:sticky lg:top-24">
          <h2 className="font-medium">Summary</h2>
          <div className="flex justify-between text-muted">
            <span>Subtotal</span>
            <span>{formatMoney(subtotal, currency)}</span>
          </div>
          {taxPercent > 0 && (
            <div className="flex justify-between text-muted">
              <span>Tax ({taxPercent}%)</span>
              <span>{formatMoney(total - subtotal, currency)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
            <span>Total</span>
            <span>{formatMoney(total, currency)}</span>
          </div>
          <ul className="space-y-1 border-t border-border pt-3 text-xs text-muted">
            {ms.map((m, i) => (
              <li key={i} className="flex justify-between">
                <span>{m.title}</span>
                <span>{formatMoney(Math.floor((total * m.percent) / 100), currency)}</span>
              </li>
            ))}
          </ul>
          <SubmitButton className="mt-2 w-full" pendingText="Saving…" disabled={pctSum !== 100 || total <= 0}>
            Save as draft
          </SubmitButton>
          <p className="text-xs text-muted">You can review the draft before sending it to the client.</p>
        </aside>
      </div>
    </ActionForm>
  );
}
