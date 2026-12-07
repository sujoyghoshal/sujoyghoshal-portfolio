import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Smartphone } from "lucide-react";
import { LoginForm } from "@/components/forms/auth-forms";
import { EmailCodeForm } from "@/components/forms/email-code-form";
import { GoogleButton, SocialIconRow } from "@/components/forms/google-button";
import { PhoneCodeForm } from "@/components/forms/phone-code-form";
import { buttonVariants } from "@/components/ui/button";
import { Alert } from "@/components/ui/misc";
import { emailOtpEnabled, integrations, firebasePhoneConfig } from "@/lib/env";
import { currentUser } from "@/lib/rbac";
import { safeAuthRedirect } from "@/lib/auth-redirect";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

const ERRORS: Record<string, string> = {
  OAuthAccountNotLinked: "This email is already registered with a different sign-in method.",
  AccessDenied: "Access denied. Your account may be disabled, or your Google/GitHub/LinkedIn email isn't verified.",
  Configuration: "Sign-in is temporarily unavailable. Please try again later.",
  OAuthCallbackError: "That sign-in provider couldn't complete the login. Try another option or try again later.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string; error?: string; method?: string }> }) {
  const { callbackUrl, error, method } = await searchParams;
  const cb = safeAuthRedirect(callbackUrl);
  const phoneOtp = Boolean(firebasePhoneConfig);
  const view = (method === "phone" && phoneOtp) || method === "password" || (method === "code" && emailOtpEnabled) ? method : "choices";
  const initialError = error ? (Object.hasOwn(ERRORS, error) ? ERRORS[error] : "Sign-in failed. Please try again.") : undefined;
  const user = await currentUser();
  if (user) redirect(user.role === "ADMIN" && cb === "/dashboard" ? "/admin" : cb);

  function loginHref(next?: string) {
    const query = new URLSearchParams();
    if (cb !== "/dashboard") query.set("callbackUrl", cb);
    if (next) query.set("method", next);
    return query.size ? `/login?${query}` : "/login";
  }

  const title = {
    choices: "Sign in",
    phone: "Sign in with mobile",
    password: "Sign in with email",
    code: "Sign in with an email code",
  }[view];
  const mobileButton = cn(buttonVariants({ size: "lg" }), "w-full");

  return (
    <>
      {view !== "choices" && (
        <Link href={loginHref()} className="mb-4 inline-flex min-h-11 w-fit items-center gap-2 text-sm font-medium text-accent">
          <ArrowLeft aria-hidden className="size-4" /> All sign-in options
        </Link>
      )}
      <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
      {view === "choices" && <p className="mt-2 text-sm text-muted">Access your projects, quotations, and payments.</p>}
      {initialError && <div className="mt-5"><Alert tone="error">{initialError}</Alert></div>}
      <div className="mt-7 space-y-3">
        {view === "choices" && (
          <>
            {integrations.google && <GoogleButton callbackUrl={cb} />}
            <SocialIconRow callbackUrl={cb} github={integrations.github} linkedin={integrations.linkedin} />
            {phoneOtp && (
              <Link href={loginHref("phone")} className={mobileButton}>
                <Smartphone aria-hidden /> Continue with mobile number
              </Link>
            )}
            <Link href={loginHref("password")} className="mx-auto flex min-h-11 w-fit items-center px-2 text-sm font-medium text-accent underline-offset-4 hover:underline">
              Sign in with email
            </Link>
          </>
        )}
        {view === "phone" && (firebasePhoneConfig
          ? <PhoneCodeForm purpose="login" callbackUrl={cb} firebase={firebasePhoneConfig} />
          : <Alert>SMS sign-in is currently unavailable.</Alert>)}
        {view === "password" && (
          <>
            <LoginForm callbackUrl={cb} />
            {emailOtpEnabled && <Link href={loginHref("code")} className="inline-flex min-h-11 items-center text-sm font-medium text-accent">Use an email code instead</Link>}
          </>
        )}
        {view === "code" && (
          <>
            <EmailCodeForm callbackUrl={cb} />
            <Link href={loginHref("password")} className="inline-flex min-h-11 items-center text-sm font-medium text-accent">Use my password</Link>
          </>
        )}
      </div>
      {view === "choices" && <p className="mt-6 text-center text-sm text-muted">
        New here?{" "}
        <Link href="/register" className="text-fg underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>}
    </>
  );
}
