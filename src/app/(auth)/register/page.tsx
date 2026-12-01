import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/forms/auth-forms";
import { Divider, GoogleButton } from "@/components/forms/google-button";
import { integrations } from "@/lib/env";
import { getSettings } from "@/lib/settings";
import { Alert } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Create account", robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  const { general } = await getSettings();
  return (
    <>
      <h1 className="font-display text-3xl font-semibold tracking-tight">Create your account</h1>
      <p className="mt-2 text-sm text-muted">Track inquiries, accept quotations and pay securely.</p>
      <div className="mt-8">
        {!general.allowRegistration ? (
          <Alert>Registration is currently closed. Existing clients can still sign in.</Alert>
        ) : (
          <>
            {integrations.google && (
              <>
                <GoogleButton callbackUrl="/dashboard" />
                <Divider />
              </>
            )}
            <RegisterForm defaultEmail={email} />
          </>
        )}
      </div>
      <p className="mt-8 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="text-fg underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
