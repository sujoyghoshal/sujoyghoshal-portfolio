import Image from "next/image";
import { requireUserPage } from "@/lib/rbac";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui/misc";
import { ProfileForms } from "@/components/dashboard/profile-forms";
import { PhoneCodeForm } from "@/components/forms/phone-code-form";
import { SubmitButton } from "@/components/ui/submit-button";
import { removePhoneLink } from "@/app/actions/phone";
import { formatDate } from "@/lib/utils";
import { firebasePhoneConfig } from "@/lib/env";

export default async function ProfilePage() {
  const user = await requireUserPage("/dashboard/profile");
  const [profile, row, accounts] = await Promise.all([
    db.profile.findUnique({ where: { userId: user.id } }),
    db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true, verifiedPhone: true } }),
    db.account.findMany({ where: { userId: user.id }, select: { provider: true } }),
  ]);
  return (
    <>
      <PageHeader title="Profile" description="Your details appear on quotations and invoices." />
      <section aria-label="Account details" className="card mb-6 flex flex-wrap items-center gap-4 p-5">
        {user.image && <Image src={user.image} width={48} height={48} alt="" className="size-12 rounded-full object-cover" />}
        <div className="min-w-0 flex-1">
          <p className="break-words font-medium">{user.name || user.email}</p>
          <p className="mt-1 text-sm text-muted">Member since {formatDate(user.createdAt)}</p>
        </div>
        <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <div><dt className="sr-only">Email status</dt><dd>{user.emailVerified ? "Email verified" : "Email unverified"}</dd></div>
          {firebasePhoneConfig && <div><dt className="sr-only">Mobile sign-in status</dt><dd className="text-muted">{row.verifiedPhone ? "Mobile number verified" : "Mobile sign-in needs verification"}</dd></div>}
        </dl>
      </section>
      <ProfileForms
        user={{ name: user.name ?? "", email: user.email }}
        profile={{
          phone: profile?.phone ?? "",
          company: profile?.company ?? "",
          country: profile?.country ?? "",
          address: profile?.address ?? "",
          gstin: profile?.gstin ?? "",
        }}
        hasPassword={Boolean(row.passwordHash)}
        providers={accounts.map((a) => a.provider)}
      />
      {firebasePhoneConfig && user.emailVerified && (
        <section className="card mt-6 max-w-xl p-6">
          <h2 className="font-medium">Mobile sign-in</h2>
          {row.verifiedPhone ? (
            <>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted">Verified number {row.verifiedPhone}</p>
                <form action={removePhoneLink}>
                  <SubmitButton variant="outline" size="sm" pendingText="Removing…">Remove</SubmitButton>
                </form>
              </div>
              <details className="mt-4">
                <summary className="cursor-pointer text-sm">Change sign-in number</summary>
                <div className="mt-4"><PhoneCodeForm key={row.verifiedPhone} purpose="link" firebase={firebasePhoneConfig} /></div>
              </details>
            </>
          ) : (
            <div className="mt-4">
              <p className="mb-4 text-sm text-muted">Verify a mobile number to sign in with an SMS code.</p>
              <PhoneCodeForm purpose="link" defaultPhone={profile?.phone ?? ""} firebase={firebasePhoneConfig} />
            </div>
          )}
        </section>
      )}
    </>
  );
}
