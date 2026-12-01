import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, MailWarning } from "lucide-react";
import { consumeVerifyToken } from "@/app/actions/auth";

export const metadata: Metadata = { title: "Verify email", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const result = token ? await consumeVerifyToken(token) : { ok: false as const };
  return result.ok ? (
    <div>
      <CheckCircle2 className="size-12" strokeWidth={1.4} />
      <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight">Email verified</h1>
      <p className="mt-2 text-sm text-muted">{result.email} is confirmed. Any inquiries you sent from this address are now linked to your account.</p>
      <Link href="/login" className="mt-8 inline-flex h-11 w-full items-center justify-center rounded-full bg-fg text-sm font-medium text-bg">
        Sign in
      </Link>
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
