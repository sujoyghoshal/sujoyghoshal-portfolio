"use server";
import { db } from "@/lib/db";
import { publicTestimonialSchema } from "@/lib/validators";
import { rateLimit, RateLimitError } from "@/lib/rate-limit";
import { ipHash } from "@/lib/request";
import { notifyAdmins } from "@/lib/notify";

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string[]> };

/** Public testimonial submission — stored unpublished; only shown after admin approval. */
export async function submitTestimonial(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = publicTestimonialSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
  if (parsed.data.website) return { ok: true, message: "Thank you!" }; // honeypot
  try {
    await rateLimit(`testimonial:${await ipHash()}`, 3, 3600);
  } catch (e) {
    if (e instanceof RateLimitError) return { message: e.message };
    throw e;
  }
  const { website: _w, ...data } = parsed.data;
  await db.testimonial.create({ data: { ...data, published: false } });
  await notifyAdmins("New testimonial submitted", `${data.clientName} left feedback — review before publishing.`, "/admin/testimonials");
  return { ok: true, message: "Thank you! Your feedback will appear once it's been reviewed." };
}
