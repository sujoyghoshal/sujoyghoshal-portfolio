import Link from "next/link";
import { db } from "@/lib/db";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { markAllNotificationsRead, markNotificationRead } from "@/app/actions/client";
import { InlineAction } from "@/components/dashboard/action-form";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatDate } from "@/lib/utils";

export async function NotificationsList({ userId }: { userId: string }) {
  const rows = await db.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 100 });
  const unread = rows.filter((r) => !r.readAt).length;
  return (
    <>
      <PageHeader title="Notifications" description={unread ? `${unread} unread` : "You're all caught up."}>
        {unread > 0 && (
          <InlineAction action={markAllNotificationsRead}>
            <SubmitButton variant="outline" size="sm">
              Mark all as read
            </SubmitButton>
          </InlineAction>
        )}
      </PageHeader>
      {rows.length ? (
        <ul className="card divide-y divide-border">
          {rows.map((n) => (
            <li key={n.id} className="flex items-start justify-between gap-4 px-5 py-4">
              <div className="min-w-0">
                <p className="flex items-center gap-2 font-medium">
                  {!n.readAt && <span className="size-2 shrink-0 rounded-full bg-fg" aria-label="Unread" />}
                  {n.href ? (
                    <Link href={n.href} className="hover:underline">
                      {n.title}
                    </Link>
                  ) : (
                    n.title
                  )}
                </p>
                <p className="mt-0.5 text-sm text-muted">{n.body}</p>
                <p className="mt-1 font-mono text-[11px] text-muted">{formatDate(n.createdAt, { hour: "2-digit", minute: "2-digit" })}</p>
              </div>
              {!n.readAt && (
                <InlineAction action={markNotificationRead.bind(null, n.id)}>
                  <SubmitButton variant="ghost" size="sm">
                    Mark read
                  </SubmitButton>
                </InlineAction>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No notifications" />
      )}
    </>
  );
}

