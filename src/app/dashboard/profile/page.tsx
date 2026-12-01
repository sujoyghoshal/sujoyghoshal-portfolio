import { requireUserPage } from "@/lib/rbac";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui/misc";
import { ProfileForms } from "@/components/dashboard/profile-forms";

export default async function ProfilePage() {
  const user = await requireUserPage("/dashboard/profile");
  const [profile, row, accounts] = await Promise.all([
    db.profile.findUnique({ where: { userId: user.id } }),
    db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } }),
    db.account.findMany({ where: { userId: user.id }, select: { provider: true } }),
  ]);
  return (
    <>
      <PageHeader title="Profile" description="Your details appear on quotations and invoices." />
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
    </>
  );
}
