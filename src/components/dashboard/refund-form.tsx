"use client";
import { useState } from "react";
import { ActionForm } from "./action-form";
import { refundPayment } from "@/app/actions/admin/payments";
import { SubmitButton } from "@/components/ui/submit-button";

export function RefundForm({ id, max }: { id: string; max: number }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="text-xs text-muted underline underline-offset-4 hover:text-fg">
        Refund…
      </button>
    );
  return (
    <ActionForm action={refundPayment.bind(null, id)} className="w-52 space-y-2">
      <input
        name="amount"
        type="number"
        step="0.01"
        min="0.01"
        max={max}
        placeholder={`Full: ${max}`}
        aria-label="Refund amount"
        className="h-8 w-full rounded-lg border border-border bg-bg-2 px-2 text-xs"
      />
      <div className="flex gap-1">
        <SubmitButton size="sm" variant="danger" pendingText="…" onClick={(e) => !confirm("Issue this refund through the payment provider?") && e.preventDefault()}>
          Refund
        </SubmitButton>
        <button type="button" onClick={() => setOpen(false)} className="px-2 text-xs text-muted">
          Cancel
        </button>
      </div>
    </ActionForm>
  );
}
