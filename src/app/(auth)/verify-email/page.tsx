import type { Metadata } from "next";
import Link from "next/link";
import { MailCheck, MailWarning } from "lucide-react";
import { VerifyEmailForm } from "@/components/forms/auth-forms";

export const metadata: Metadata = { title: "Verify email", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return typeof token === "string" && token.length >= 20 && token.length <= 200 ? (
    <div>
      <MailCheck className="size-12" strokeWidth={1.4} />
      <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight">Confirm your email</h1>
      <p className="mt-2 text-sm text-muted">Confirm your address to sign in and link any earlier inquiries.</p>
      <div className="mt-8"><VerifyEmailForm token={token} /></div>
    </div>
  ) : (
    <div>
      <MailWarning className="size-12" strokeWidth={1.4} />
      <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight">Link invalid or expired</h1>
      <p className="mt-2 text-sm text-muted">Verification links expire after 24 hours and can be used once. Sign in to request a new one.</p>
      <Link href="/login" className="mt-8 inline-flex h-11 w-full items-center justify-center rounded-full border border-border text-sm">
        Go to sign in
      </Link>
    </div>
  );
}
