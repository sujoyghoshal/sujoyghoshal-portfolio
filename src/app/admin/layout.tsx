import type { Metadata } from "next";
import { DashboardShell, type NavGroup } from "@/components/dashboard/shell";
import { requireAdminPage } from "@/lib/rbac";
import { getSettings } from "@/lib/settings";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdminPage();
  const [{ general }, newInquiries, pendingTestimonials, unread] = await Promise.all([
    getSettings(),
    db.inquiry.count({ where: { status: "NEW" } }),
    db.testimonial.count({ where: { published: false } }),
    db.notification.count({ where: { userId: user.id, readAt: null } }),
  ]);
  const groups: NavGroup[] = [
    {
      items: [
        { href: "/admin", label: "Overview", icon: "overview" },
        { href: "/admin/notifications", label: "Notifications", icon: "bell", badge: unread },
      ],
    },
    {
      title: "Business",
      items: [
        { href: "/admin/inquiries", label: "Inquiries", icon: "inbox", badge: newInquiries },
        { href: "/admin/quotations", label: "Quotations", icon: "quote" },
        { href: "/admin/work", label: "Client projects", icon: "work" },
        { href: "/admin/clients", label: "Clients", icon: "users" },
        { href: "/admin/payments", label: "Payments", icon: "card" },
      ],
    },
    {
      title: "Website",
      items: [
        { href: "/admin/projects", label: "Portfolio projects", icon: "folder" },
        { href: "/admin/services", label: "Services", icon: "briefcase" },
        { href: "/admin/team", label: "Team", icon: "users" },
        { href: "/admin/testimonials", label: "Testimonials", icon: "testimonial", badge: pendingTestimonials },
        { href: "/admin/skills", label: "Skills", icon: "sparkles" },
        { href: "/admin/resume", label: "Resume & about", icon: "content" },
        { href: "/admin/content", label: "Homepage content", icon: "content" },
        { href: "/admin/media", label: "Resume, photo & logo", icon: "upload" },
      ],
    },
    {
      title: "System",
      items: [
        { href: "/admin/settings", label: "Settings", icon: "settings" },
        { href: "/admin/activity", label: "Activity log", icon: "history" },
      ],
    },
  ];
  return (
    <DashboardShell groups={groups} user={user} brandName={general.brandName} label="Admin">
      {children}
    </DashboardShell>
  );
}
