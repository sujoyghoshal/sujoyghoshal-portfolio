"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  forgotPasswordAction,
  loginAction,
  registerAction,
  resendVerificationAction,
  resetPasswordAction,
  verifyEmailAction,
  type AuthState,
} from "@/app/actions/auth";
import { Field, IndianMobileInput, Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { Alert } from "@/components/ui/misc";

function PasswordInput({ name, autoComplete, invalid }: { name: string; autoComplete: string; invalid?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input id={name} name={name} type={show ? "text" : "password"} autoComplete={autoComplete} required aria-invalid={invalid || undefined} className="pr-11" />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-fg">
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export function LoginForm({ callbackUrl, initialError }: { callbackUrl: string; initialError?: string }) {
  const [state, action] = useActionState<AuthState, FormData>(loginAction, {});
  const [email, setEmail] = useState("");
  const [resend, resendAction] = useActionState<AuthState, FormData>(resendVerificationAction, {});
  const msg = state.message ?? initialError;
  return (
    <>
      <form action={action} className="space-y-4">
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <Field label="Email" name="email">
          <Input id="email" name="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password" name="password">
          <PasswordInput name="password" autoComplete="current-password" />
        </Field>
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-xs text-muted hover:text-fg">
            Forgot password?
          </Link>
        </div>
        {msg && <Alert tone="error">{msg}</Alert>}
        <SubmitButton className="w-full" size="lg" pendingText="Signing in…">
          Sign in
        </SubmitButton>
      </form>
      {state.errors?.unverified && (
        <form action={resendAction} className="mt-3">
          <input type="hidden" name="email" value={email} />
          {resend.message ? <Alert tone="success">{resend.message}</Alert> : <SubmitButton variant="outline" className="w-full">Resend verification email</SubmitButton>}
        </form>
      )}
    </>
  );
}

export function RegisterForm({ defaultEmail }: { defaultEmail?: string }) {
  const [state, action] = useActionState<AuthState, FormData>(registerAction, {});
  if (state.ok) return <Alert tone="success">{state.message}</Alert>;
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-4">
      <Field label="Full name" name="name" error={e.name}>
        <Input id="name" name="name" autoComplete="name" required />
      </Field>
      <Field label="Email" name="email" error={e.email}>
        <Input id="email" name="email" type="email" autoComplete="email" defaultValue={defaultEmail} required />
      </Field>
      <Field label="Mobile number (optional)" name="phone" error={e.phone}>
        <IndianMobileInput name="phone" />
      </Field>
      <Field label="Password" name="password" error={e.password} hint="8+ characters with a letter and a number">
        <PasswordInput name="password" autoComplete="new-password" invalid={!!e.password} />
      </Field>
      <Field label="Confirm password" name="confirm" error={e.confirm}>
        <PasswordInput name="confirm" autoComplete="new-password" invalid={!!e.confirm} />
      </Field>
      {state.message && <Alert tone="error">{state.message}</Alert>}
      <SubmitButton className="w-full" size="lg" pendingText="Creating account…">
        Create account
      </SubmitButton>
    </form>
  );
}

export function VerifyEmailForm({ token }: { token: string }) {
  const [state, action] = useActionState<AuthState, FormData>(verifyEmailAction, {});
  return state.ok ? (
    <div className="space-y-4">
      <Alert tone="success">{state.message}</Alert>
      <Link href="/login" className="inline-flex h-11 w-full items-center justify-center rounded-full bg-fg text-sm font-medium text-bg">Sign in</Link>
    </div>
  ) : (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <Field label="Your account password" name="password" hint="Use the password you chose when you signed up.">
        <PasswordInput name="password" autoComplete="current-password" />
      </Field>
      {state.message && <Alert tone="error">{state.message}</Alert>}
      <SubmitButton size="lg" className="w-full" pendingText="Verifying…">Confirm email</SubmitButton>
    </form>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState<AuthState, FormData>(forgotPasswordAction, {});
  if (state.ok) return <Alert tone="success">{state.message}</Alert>;
  return (
    <form action={action} className="space-y-4">
      <Field label="Email" name="email" error={state.errors?.email}>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      {state.message && <Alert tone="error">{state.message}</Alert>}
      <SubmitButton className="w-full" size="lg" pendingText="Sending…">
        Send reset link
      </SubmitButton>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState<AuthState, FormData>(resetPasswordAction, {});
  if (state.ok)
    return (
      <div className="space-y-4">
        <Alert tone="success">{state.message}</Alert>
        <Link href="/login" className="inline-flex h-11 w-full items-center justify-center rounded-full bg-fg text-sm font-medium text-bg">
          Go to sign in
        </Link>
      </div>
    );
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <Field label="New password" name="password" error={e.password} hint="8+ characters with a letter and a number">
        <PasswordInput name="password" autoComplete="new-password" invalid={!!e.password} />
      </Field>
      <Field label="Confirm new password" name="confirm" error={e.confirm}>
        <PasswordInput name="confirm" autoComplete="new-password" invalid={!!e.confirm} />
      </Field>
      {state.message && <Alert tone="error">{state.message}</Alert>}
      <SubmitButton className="w-full" size="lg" pendingText="Updating…">
        Update password
      </SubmitButton>
    </form>
  );
}
