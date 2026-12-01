import type { Metadata } from "next";
import Link from "next/link";
import { ForgotForm } from "@/components/forms/auth-forms";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default function ForgotPage() {
  return (
    <>
      <h1 className="font-display text-3xl font-semibold tracking-tight">Reset your password</h1>
      <p className="mt-2 text-sm text-muted">Enter your email and we&apos;ll send you a secure reset link.</p>
      <div className="mt-8">
        <ForgotForm />
      </div>
      <p className="mt-8 text-center text-sm text-muted">
        <Link href="/login" className="text-fg underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </p>
    </>
  );
}
