import { requireAdminPage } from "@/lib/rbac";
import { NotificationsList } from "@/components/dashboard/notifications-list";

export default async function Page() {
  const user = await requireAdminPage();
  return <NotificationsList userId={user.id} />;
}
