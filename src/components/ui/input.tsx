import * as React from "react";
import { cn } from "@/lib/utils";

const field =
  "w-full rounded-xl border border-border bg-bg-2/60 px-4 text-sm text-fg placeholder:text-muted/70 transition-colors focus:border-fg/50 focus:outline-none focus:ring-2 focus:ring-fg/10 disabled:opacity-50 aria-[invalid=true]:border-red-500/70";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => (
  <input ref={ref} className={cn(field, "h-11", p.type === "file" && "py-2.5 file:mr-3 file:rounded-full file:border-0 file:bg-fg/10 file:px-3 file:py-1 file:text-xs file:text-fg", className)} {...p} />
));
Input.displayName = "Input";

export function IndianMobileInput({ name, defaultValue }: { name: string; defaultValue?: string }) {
  return (
    <div className="relative">
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted">+91</span>
      <Input id={name} name={name} type="tel" inputMode="tel" autoComplete="tel-national" defaultValue={defaultValue?.replace(/^\+91\s*/, "")} maxLength={24} placeholder="10-digit mobile number" className="pl-12" />
    </div>
  );
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, ref) => (
  <textarea ref={ref} className={cn(field, "min-h-28 py-3 leading-relaxed", className)} {...p} />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(({ className, ...p }, ref) => (
  <select
    ref={ref}
    className={cn(
      field,
      "h-11 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23a1a1aa%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[right_1rem_center] bg-no-repeat pr-10",
      className,
    )}
    {...p}
  />
));
Select.displayName = "Select";

export function Label({ className, ...p }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block text-sm font-medium text-fg", className)} {...p} />;
}

export function Field({
  label,
  name,
  error,
  hint,
  children,
  className,
  required,
}: {
  label: string;
  name: string;
  error?: string[] | string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
  required?: boolean;
}) {
  const msg = Array.isArray(error) ? error[0] : error;
  return (
    <div className={className}>
      <Label htmlFor={name}>
        {label}
        {required && <span className="text-muted"> *</span>}
      </Label>
      {children}
      {msg ? (
        <p id={`${name}-error`} className="mt-1.5 text-xs text-red-500" role="alert">
          {msg}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Checkbox({ label, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm">
      <input type="checkbox" className="size-4 rounded border-border accent-[var(--fg)]" {...p} />
      {label}
    </label>
  );
}
