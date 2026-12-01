"use server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { inquirySchema } from "@/lib/validators";
import { inquiryReference } from "@/lib/ids";
import { rateLimit, RateLimitError } from "@/lib/rate-limit";
import { ipHash } from "@/lib/request";
import { uploadPrivate, UploadError } from "@/lib/storage";
import { notifyAdmins } from "@/lib/notify";
import { adminInquiryEmail, inquiryConfirmationEmail } from "@/lib/emails";
import { audit } from "@/lib/audit";
import { currentUser } from "@/lib/rbac";

export type InquiryState = {
  ok?: boolean;
  reference?: string;
  emailSent?: boolean;
  message?: string;
  errors?: Record<string, string[]>;
};

export async function submitInquiry(_: InquiryState, fd: FormData): Promise<InquiryState> {
  const raw = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string"));
  const parsed = inquirySchema.safeParse(raw);
  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors as Record<string, string[]>, message: "Please fix the highlighted fields." };
  }
  const data = parsed.data;
  if (data.website) return { ok: true, reference: "SG-RECEIVED" }; // bot honeypot — pretend success

  const ip = await ipHash();
  try {
    await rateLimit(`inquiry:${ip}`, 5, 3600);
    await rateLimit(`inquiry-email:${data.email}`, 5, 3600);
  } catch (e) {
    if (e instanceof RateLimitError) return { message: e.message };
    throw e;
  }

  const user = await currentUser();
  let serviceId: string | null = null;
  if (data.serviceId) {
    const svc = await db.service.findUnique({ where: { id: data.serviceId }, select: { id: true } });
    serviceId = svc?.id ?? null;
  }

  let attachment: { key: string; name: string; size: number } | null = null;
  const file = fd.get("attachment");
  if (file instanceof File && file.size > 0) {
    try {
      attachment = await uploadPrivate(file, "inquiries");
    } catch (e) {
      if (e instanceof UploadError) return { errors: { attachment: [e.message] }, message: e.message };
      throw e;
    }
  }

  // Link to the signed-in account, or to an existing *verified* account with the same email.
  let userId = user?.id ?? null;
  if (!userId) {
    const existing = await db.user.findUnique({ where: { email: data.email }, select: { id: true, emailVerified: true } });
    if (existing?.emailVerified) userId = existing.id;
  }

  let inquiry: { id: string; reference: string } | null = null;
  for (let attempt = 0; attempt < 5 && !inquiry; attempt++) {
    try {
      inquiry = await db.inquiry.create({
        data: {
          reference: inquiryReference(),
          userId,
          serviceId,
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          company: data.company,
          title: data.title,
          category: data.category,
          description: data.description,
          budget: data.budget,
          deadline: data.deadline,
          contactMethod: data.contactMethod,
          attachmentKey: attachment?.key,
          attachmentName: attachment?.name,
          attachmentSize: attachment?.size,
          ipHash: ip,
          events: { create: { status: "NEW", message: "Inquiry received." } },
        },
        select: { id: true, reference: true },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") continue; // reference collision → retry
      throw e;
    }
  }
  if (!inquiry) return { message: "Could not save your inquiry. Please try again." };

  const [emailSent] = await Promise.all([
    inquiryConfirmationEmail(data.email, data.fullName, inquiry.reference, data.title),
    adminInquiryEmail({ ...inquiry, fullName: data.fullName, email: data.email, title: data.title, budget: data.budget, category: data.category }),
    notifyAdmins("New project inquiry", `${data.fullName}: ${data.title} (${inquiry.reference})`, `/admin/inquiries/${inquiry.id}`),
    audit("inquiry.create", "inquiry", inquiry.id, userId),
  ]);

  return { ok: true, reference: inquiry.reference, emailSent };
}
