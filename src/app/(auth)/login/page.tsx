import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/forms/auth-forms";
import { Divider, GoogleButton } from "@/components/forms/google-button";
import { integrations } from "@/lib/env";
import { currentUser } from "@/lib/rbac";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

const ERRORS: Record<string, string> = {
  OAuthAccountNotLinked: "This email is already registered with a different sign-in method.",
  AccessDenied: "Access denied. Your account may be disabled.",
  Configuration: "Sign-in is temporarily unavailable. Please try again later.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string; error?: string }> }) {
  const { callbackUrl, error } = await searchParams;
  const cb = callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : "/dashboard";
  const user = await currentUser();
  if (user) redirect(user.role === "ADMIN" && cb === "/dashboard" ? "/admin" : cb);
  return (
    <>
      <h1 className="font-display text-3xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mt-2 text-sm text-muted">Sign in to track your projects and payments.</p>
      <div className="mt-8">
        {integrations.google && (
          <>
            <GoogleButton callbackUrl={cb} />
            <Divider />
          </>
        )}
        <LoginForm callbackUrl={cb} initialError={error ? (ERRORS[error] ?? "Sign-in failed. Please try again.") : undefined} />
      </div>
      <p className="mt-8 text-center text-sm text-muted">
        New here?{" "}
        <Link href="/register" className="text-fg underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}
