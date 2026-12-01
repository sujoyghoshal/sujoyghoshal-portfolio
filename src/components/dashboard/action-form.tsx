"use client";
import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export type ActionState = { ok?: boolean; message?: string; errors?: Record<string, string[]>; redirect?: string };
type Action = (state: ActionState, fd: FormData) => Promise<ActionState>;

/**
 * Wraps a server action with pending state + inline success/error messages.
 * Field errors are exposed through a render prop.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess,
}: {
  action: Action;
  children: React.ReactNode | ((errors: Record<string, string[]>) => React.ReactNode);
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(action, {});
  const ref = useRef<HTMLFormElement>(null);
  const router = useRouter();
  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
    if (state.redirect) router.push(state.redirect);
  }, [state, resetOnSuccess, router]);
  return (
    <form ref={ref} action={formAction} className={cn("space-y-4", className)}>
      {typeof children === "function" ? children(state.errors ?? {}) : children}
      {state.message && <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>}
    </form>
  );
}

/** Small inline form for one-click actions (delete, toggle) with optional confirmation. */
export function InlineAction({
  action,
  children,
  confirm,
  className,
}: {
  action: (fd: FormData) => Promise<void>;
  children: React.ReactNode;
  confirm?: string;
  className?: string;
}) {
  return (
    <form
      action={action}
      className={cn("inline", className)}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {children}
    </form>
  );
}
