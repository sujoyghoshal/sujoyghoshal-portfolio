import type { Metadata } from "next";
import { DashboardShell, type NavGroup } from "@/components/dashboard/shell";
import { requireUserPage } from "@/lib/rbac";
import { getSettings } from "@/lib/settings";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUserPage("/dashboard");
  const [{ general }, unread, openQuotes] = await Promise.all([
    getSettings(),
    db.notification.count({ where: { userId: user.id, readAt: null } }),
    db.quotation.count({ where: { clientId: user.id, status: "SENT" } }),
  ]);
  const groups: NavGroup[] = [
    {
      items: [
        { href: "/dashboard", label: "Overview", icon: "overview" },
        { href: "/dashboard/inquiries", label: "Inquiries", icon: "inbox" },
        { href: "/dashboard/quotations", label: "Quotations", icon: "quote", badge: openQuotes },
        { href: "/dashboard/projects", label: "Projects", icon: "folder" },
        { href: "/dashboard/payments", label: "Payments & invoices", icon: "card" },
        { href: "/dashboard/notifications", label: "Notifications", icon: "bell", badge: unread },
        { href: "/dashboard/profile", label: "Profile", icon: "user" },
      ],
    },
    ...(user.role === "ADMIN" ? [{ title: "Admin", items: [{ href: "/admin", label: "Admin dashboard", icon: "settings" as const }] }] : []),
  ];
  return (
    <DashboardShell groups={groups} user={user} brandName={general.brandName} label="Client dashboard">
      {children}
    </DashboardShell>
  );
}
