"use client";
import { ActionForm, type ActionState } from "./action-form";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";

export type FieldDef =
  | { name: string; label: string; type?: "text" | "email" | "url" | "number" | "date" | "month"; hint?: string; full?: boolean; required?: boolean }
  | { name: string; label: string; type: "textarea"; rows?: number; hint?: string; full?: boolean; required?: boolean }
  | { name: string; label: string; type: "checkbox"; hint?: string; full?: boolean }
  | { name: string; label: string; type: "select"; options: [string, string][]; hint?: string; full?: boolean };

export function SettingsForm({
  action,
  fields,
  values,
  submitLabel = "Save",
  reset,
}: {
  action: (s: ActionState, fd: FormData) => Promise<ActionState>;
  fields: FieldDef[];
  values: Record<string, unknown>;
  submitLabel?: string;
  reset?: boolean;
}) {
  return (
    <ActionForm action={action} resetOnSuccess={reset} className="grid gap-4 space-y-0 sm:grid-cols-2">
      {(e) => (
        <>
          {fields.map((f) => {
            const v = values[f.name];
            const cls = f.full || f.type === "textarea" ? "sm:col-span-2" : undefined;
            if (f.type === "checkbox")
              return (
                <div key={f.name} className={cls ?? "sm:col-span-2"}>
                  <Checkbox name={f.name} label={f.label} defaultChecked={Boolean(v)} />
                  {f.hint && <p className="mt-1 pl-6 text-xs text-muted">{f.hint}</p>}
                </div>
              );
            return (
              <Field key={f.name} label={f.label} name={f.name} error={e[f.name]} hint={f.hint} className={cls}>
                {f.type === "textarea" ? (
                  <Textarea id={f.name} name={f.name} defaultValue={String(v ?? "")} rows={f.rows ?? 4} required={f.required} />
                ) : f.type === "select" ? (
                  <Select id={f.name} name={f.name} defaultValue={String(v ?? "")}>
                    {f.options.map(([val, l]) => (
                      <option key={val} value={val}>
                        {l}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Input id={f.name} name={f.name} type={f.type ?? "text"} defaultValue={v == null ? "" : String(v)} required={f.required} />
                )}
              </Field>
            );
          })}
          <div className="sm:col-span-2">
            <SubmitButton pendingText="Saving…">{submitLabel}</SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}
