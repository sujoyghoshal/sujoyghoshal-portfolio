"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/rbac";
import { quotationSchema } from "@/lib/validators";
import { computeQuotation, MIN_CHARGE, splitMilestones } from "@/lib/pricing";
import { quotationNumber, randomToken, sha256 } from "@/lib/ids";
import { notify } from "@/lib/notify";
import { quotationSentEmail } from "@/lib/emails";
import { esc, layout, sendMailSafe } from "@/lib/email";
import { env } from "@/lib/env";
import { audit } from "@/lib/audit";
import { formatMoney } from "@/lib/utils";
import type { ActionState } from "@/components/dashboard/action-form";

/** Make sure a guest inquiry has a client account to attach the quotation to. */
async function ensureClientForInquiry(inquiryId: string) {
  const inq = await db.inquiry.findUniqueOrThrow({ where: { id: inquiryId } });
  if (inq.userId) return inq.userId;
  const user =
    (await db.user.findUnique({ where: { email: inq.email } })) ??
    (await db.user.create({ data: { email: inq.email, name: inq.fullName, role: "CLIENT", profile: { create: { phone: inq.phone, company: inq.company } } } }));
  await db.inquiry.update({ where: { id: inquiryId }, data: { userId: user.id } });
  return user.id;
}

export async function createQuotation(_: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  let payload: unknown;
  try {
    payload = JSON.parse(String(fd.get("payload") ?? "{}"));
  } catch {
    return { message: "Invalid form data." };
  }
  const input = payload as Record<string, unknown>;
  if (input.inquiryId && !input.clientId) input.clientId = await ensureClientForInquiry(String(input.inquiryId));
  const parsed = quotationSchema.safeParse(input);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return { message: flat.formErrors[0] ?? Object.values(flat.fieldErrors).flat()[0] ?? "Please check the form." };
  }
  const d = parsed.data;
  const client = await db.user.findUnique({ where: { id: d.clientId } });
  if (!client) return { message: "Client not found." };

  const { lineItems, subtotal, total } = computeQuotation(d.items, d.taxPercent);
  let milestones;
  try {
    milestones = splitMilestones(total, d.milestones);
  } catch (e) {
    return { message: (e as Error).message };
  }
  if (milestones.some((m) => m.amount < MIN_CHARGE[d.currency])) return { message: "Each milestone must be at least the payment provider minimum." };

  const q = await db.quotation.create({
    data: {
      number: quotationNumber(),
      inquiryId: d.inquiryId || null,
      clientId: d.clientId,
      title: d.title,
      scope: d.scope,
      currency: d.currency,
      subtotal,
      taxPercent: d.taxPercent,
      total,
      validUntil: d.validUntil,
      items: { create: lineItems },
      milestones: { create: milestones },
    },
  });
  await audit("quotation.create", "quotation", q.id, admin.id, { total, currency: d.currency });
  return { ok: true, message: "Draft saved.", redirect: `/admin/quotations/${q.id}` };
}

export async function sendQuotation(id: string) {
  const admin = await requireAdmin();
  const q = await db.quotation.findUniqueOrThrow({ where: { id }, include: { client: { include: { accounts: true } } } });
  if (!["DRAFT", "SENT"].includes(q.status)) return;
  await db.quotation.update({ where: { id }, data: { status: "SENT", sentAt: new Date() } });
  if (q.inquiryId) {
    await db.inquiry.update({ where: { id: q.inquiryId }, data: { status: "PROPOSAL_SENT", events: { create: { status: "PROPOSAL_SENT", message: `Quotation ${q.number} sent.` } } } });
  }
  const totalLabel = formatMoney(q.total, q.currency);
  await notify(q.clientId, "New quotation", `${q.title} — ${totalLabel}`, `/dashboard/quotations/${q.id}`);

  // Guest client without credentials → send an account set-up link (a 72h password token).
  if (!q.client.passwordHash && q.client.accounts.length === 0) {
    const token = randomToken();
    await db.authToken.create({ data: { userId: q.clientId, type: "PASSWORD_RESET", tokenHash: sha256(token), expiresAt: new Date(Date.now() + 72 * 3600_000) } });
    await sendMailSafe({
      to: q.client.email,
      subject: `Your quotation ${q.number} — set up your client account`,
      html: layout(
        "Your quotation is ready",
        `<b>${esc(q.title)}</b> — ${esc(totalLabel)}<br/><br/>Set a password to open your client dashboard, review the quotation and pay securely.`,
        { label: "Set up account", href: `${env.siteUrl}/reset-password?token=${encodeURIComponent(token)}` },
      ),
    });
  } else {
    await quotationSentEmail(q.client.email, q.number, q.title, totalLabel, q.id);
  }
  await audit("quotation.send", "quotation", id, admin.id);
  revalidatePath(`/admin/quotations/${id}`);
}

export async function expireQuotation(id: string) {
  const admin = await requireAdmin();
  await db.quotation.updateMany({ where: { id, status: { in: ["DRAFT", "SENT"] } }, data: { status: "EXPIRED" } });
  await audit("quotation.expire", "quotation", id, admin.id);
  revalidatePath(`/admin/quotations/${id}`);
}

export async function deleteQuotation(id: string) {
  const admin = await requireAdmin();
  const q = await db.quotation.findUniqueOrThrow({ where: { id }, include: { milestones: { include: { payments: true } } } });
  if (q.milestones.some((m) => m.payments.length)) throw new Error("Quotations with payments can't be deleted.");
  await db.quotation.delete({ where: { id } });
  await audit("quotation.delete", "quotation", id, admin.id);
  redirect("/admin/quotations");
}

const workSchema = z.object({
  status: z.enum(["NOT_STARTED", "IN_PROGRESS", "ON_HOLD", "COMPLETED", "CANCELLED"]),
  progress: z.coerce.number().int().min(0).max(100),
  dueDate: z.string().optional().transform((v) => (v ? new Date(v) : null)),
});

export async function updateClientProject(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = workSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { message: "Invalid values." };
  const prev = await db.clientProject.findUniqueOrThrow({ where: { id }, include: { quotation: true } });
  const d = parsed.data;
  await db.clientProject.update({
    where: { id },
    data: {
      ...d,
      progress: d.status === "COMPLETED" ? 100 : d.progress,
      completedAt: d.status === "COMPLETED" ? (prev.completedAt ?? new Date()) : null,
      startDate: prev.startDate ?? (d.status === "IN_PROGRESS" ? new Date() : null),
    },
  });
  if (prev.status !== d.status) {
    await notify(prev.clientId, `Project ${d.status === "COMPLETED" ? "completed" : "updated"}`, `${prev.name}: ${d.status.toLowerCase().replace(/_/g, " ")}`, "/dashboard/projects");
    if (prev.quotation.inquiryId && (d.status === "COMPLETED" || d.status === "IN_PROGRESS")) {
      await db.inquiry.update({ where: { id: prev.quotation.inquiryId }, data: { status: d.status, events: { create: { status: d.status } } } });
    }
  }
  await audit("client_project.update", "client_project", id, admin.id, d as unknown as object);
  revalidatePath("/admin/work");
  return { ok: true, message: "Saved." };
}
