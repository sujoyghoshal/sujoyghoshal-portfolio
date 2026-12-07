"use server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/rbac";
import { password, profileSchema } from "@/lib/validators";
import { notifyAdmins } from "@/lib/notify";
import { audit } from "@/lib/audit";
import type { ActionState } from "@/components/dashboard/action-form";

const fieldErrors = (e: z.ZodError) => e.flatten().fieldErrors as Record<string, string[]>;

export async function updateProfile(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const { name, mobile, phone, ...billing } = parsed.data;
  const profile = { ...billing, phone: mobile === undefined ? phone : mobile };
  await db.user.update({
    where: { id: user.id },
    data: { name, profile: { upsert: { create: profile, update: profile } } },
  });
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Profile saved." };
}

const changePwSchema = z
  .object({ current: z.string().max(128).optional(), password, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords do not match" });

export async function changePassword(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = changePwSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
  if (row.passwordHash && !(await bcrypt.compare(parsed.data.current ?? "", row.passwordHash))) {
    return { errors: { current: ["Current password is incorrect"] } };
  }
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(parsed.data.password, 12) } });
  await audit("user.password_change", "user", user.id, user.id);
  return { ok: true, message: row.passwordHash ? "Password updated." : "Password set — you can now also sign in with email." };
}

async function ownQuotation(userId: string, id: string) {
  const q = await db.quotation.findUnique({ where: { id } });
  if (!q || q.clientId !== userId) throw new Error("Not found");
  return q;
}

export async function acceptQuotation(id: string) {
  const user = await requireUser();
  const q = await ownQuotation(user.id, id);
  if (q.status !== "SENT") return;
  if (q.validUntil && q.validUntil < new Date()) {
    await db.quotation.update({ where: { id }, data: { status: "EXPIRED" } });
    revalidatePath(`/dashboard/quotations/${id}`);
    return;
  }
  await db.$transaction(async (tx) => {
    const updated = await tx.quotation.updateMany({ where: { id, status: "SENT" }, data: { status: "ACCEPTED", acceptedAt: new Date() } });
    if (!updated.count) return;
    await tx.clientProject.create({ data: { quotationId: id, clientId: user.id, name: q.title } });
    if (q.inquiryId) {
      await tx.inquiry.update({ where: { id: q.inquiryId }, data: { status: "ACCEPTED" } });
      await tx.inquiryEvent.create({ data: { inquiryId: q.inquiryId, status: "ACCEPTED", message: `Quotation ${q.number} accepted.` } });
    }
  });
  await notifyAdmins("Quotation accepted", `${user.name ?? user.email} accepted ${q.number}`, `/admin/quotations/${id}`);
  await audit("quotation.accept", "quotation", id, user.id);
  revalidatePath("/dashboard", "layout");
}

export async function declineQuotation(id: string) {
  const user = await requireUser();
  const q = await ownQuotation(user.id, id);
  if (q.status !== "SENT") return;
  await db.quotation.update({ where: { id }, data: { status: "DECLINED" } });
  await notifyAdmins("Quotation declined", `${user.name ?? user.email} declined ${q.number}`, `/admin/quotations/${id}`);
  await audit("quotation.decline", "quotation", id, user.id);
  revalidatePath("/dashboard", "layout");
}

export async function markAllNotificationsRead() {
  const user = await requireUser();
  await db.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/dashboard", "layout");
  revalidatePath("/admin", "layout");
}

export async function markNotificationRead(id: string) {
  const user = await requireUser();
  await db.notification.updateMany({ where: { id, userId: user.id }, data: { readAt: new Date() } });
  revalidatePath("/dashboard", "layout");
  revalidatePath("/admin", "layout");
}
