"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/rbac";
import { inquiryStatusSchema } from "@/lib/validators";
import { notify } from "@/lib/notify";
import { statusUpdateEmail } from "@/lib/emails";
import { audit } from "@/lib/audit";
import { titleCase } from "@/lib/utils";
import type { ActionState } from "@/components/dashboard/action-form";

const statusForm = z.object({
  status: inquiryStatusSchema,
  message: z.string().trim().max(1000).optional(),
  notifyClient: z.string().optional(),
});

export async function updateInquiryStatus(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = statusForm.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { message: "Invalid status." };
  const { status, message, notifyClient } = parsed.data;
  const inq = await db.inquiry.update({
    where: { id },
    data: { status, events: { create: { status, message: message || null } } },
  });
  if (notifyClient === "on") {
    await statusUpdateEmail(inq.email, inq.reference, titleCase(status), message);
    if (inq.userId) await notify(inq.userId, `Inquiry ${inq.reference}: ${titleCase(status)}`, message || "Your inquiry status was updated.", `/dashboard/inquiries/${inq.id}`);
  }
  await audit("inquiry.status", "inquiry", id, admin.id, { status });
  revalidatePath(`/admin/inquiries/${id}`);
  revalidatePath("/admin/inquiries");
  return { ok: true, message: `Status set to ${titleCase(status)}.` };
}

export async function addInquiryNote(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const body = String(fd.get("body") ?? "").trim();
  if (body.length < 1 || body.length > 5000) return { message: "Write a note (max 5000 characters)." };
  await db.inquiryNote.create({ data: { inquiryId: id, authorId: admin.id, body } });
  revalidatePath(`/admin/inquiries/${id}`);
  return { ok: true, message: "Note added." };
}

export async function deleteInquiryNote(noteId: string, inquiryId: string) {
  await requireAdmin();
  await db.inquiryNote.delete({ where: { id: noteId } });
  revalidatePath(`/admin/inquiries/${inquiryId}`);
}
