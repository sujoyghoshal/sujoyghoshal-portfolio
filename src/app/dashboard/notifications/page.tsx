import { requireUserPage } from "@/lib/rbac";
import { NotificationsList } from "@/components/dashboard/notifications-list";

export default async function Page() {
  const user = await requireUserPage("/dashboard/notifications");
  return <NotificationsList userId={user.id} />;
}
