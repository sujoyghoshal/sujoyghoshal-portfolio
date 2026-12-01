import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "@/components/forms/auth-forms";
import { Alert } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <>
      <h1 className="font-display text-3xl font-semibold tracking-tight">Choose a new password</h1>
      <div className="mt-8">
        {token ? (
          <ResetForm token={token} />
        ) : (
          <Alert tone="error">
            Missing reset token.{" "}
            <Link href="/forgot-password" className="underline">
              Request a new link
            </Link>
            .
          </Alert>
        )}
      </div>
    </>
  );
}
