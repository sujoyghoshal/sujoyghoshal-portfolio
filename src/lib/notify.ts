import "server-only";
import { db } from "./db";

export async function notify(userId: string, title: string, body: string, href?: string) {
  await db.notification.create({ data: { userId, title, body, href } });
}

export async function notifyAdmins(title: string, body: string, href?: string) {
  const admins = await db.user.findMany({ where: { role: "ADMIN", disabled: false }, select: { id: true } });
  if (admins.length) await db.notification.createMany({ data: admins.map((a) => ({ userId: a.id, title, body, href })) });
}
