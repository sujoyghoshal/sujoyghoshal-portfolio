import { z } from "zod";

const email = z.string().trim().toLowerCase().email("Enter a valid email").max(254);
const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v) || v.startsWith("/"), "Enter a valid URL")
  .transform((v) => v || null);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);
const list = z
  .string()
  .max(4000)
  .transform((s) =>
    s
      .split(/\r?\n|,/)
      .map((x) => x.trim())
      .filter(Boolean),
  );
const checkbox = z
  .union([z.literal("on"), z.literal("true"), z.literal(""), z.undefined(), z.null()])
  .transform((v) => v === "on" || v === "true");
const int = (min = 0, max = 100000) => z.coerce.number().int().min(min).max(max);

export const password = z
  .string()
  .min(8, "At least 8 characters")
  .max(128)
  .refine((value) => new TextEncoder().encode(value).length <= 72, "Use at most 72 bytes")
  .regex(/[A-Za-z]/, "Include a letter")
  .regex(/[0-9]/, "Include a number");

export const loginSchema = z.object({ email, password: z.string().min(1).max(128) });
export const otpLoginSchema = z.object({ email, code: z.string().regex(/^\d{6}$/) });

const signInPhone = z.string().trim().max(32)
  .transform((value) => value.replace(/[\s().-]/g, "").replace(/^00/, "+"))
  // Common Indian ways of writing a mobile: 98765…, 098765…, 9198765…
  .transform((value) => value.replace(/^(?:0|91)?([6-9]\d{9})$/, "+91$1"))
  .refine((value) => /^\+[1-9]\d{7,14}$/.test(value), "Enter a mobile number with its country code.");
export const phoneRequestSchema = z.object({ phone: signInPhone });
/** A Firebase ID token (JWT) as posted by the phone form. */
export const firebaseTokenSchema = z.string().min(100).max(4096).regex(/^[\w-]+\.[\w-]+\.[\w-]+$/);

export const indianMobile = z.string().trim().max(24)
  .transform((value) => value.replace(/[\s()-]/g, "").replace(/^\+91/, ""))
  .refine((value) => value === "" || /^[6-9]\d{9}$/.test(value), "Enter a valid 10-digit Indian mobile number")
  .transform((value) => value ? `+91${value}` : null);

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your name").max(80),
    email,
    phone: indianMobile.optional(),
    password,
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords do not match" });

export const forgotSchema = z.object({ email });
export const resetSchema = z
  .object({ token: z.string().min(20).max(200), password, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords do not match" });

import { BUDGETS, PROJECT_CATEGORIES } from "./constants";
export { BUDGETS, PROJECT_CATEGORIES };

export const inquirySchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name").max(100),
  email,
  phone: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number")
    .max(20)
    .regex(/^[+()\d\s-]+$/, "Enter a valid phone number"),
  company: optionalText(120),
  title: z.string().trim().min(3, "Give your project a title").max(140),
  category: z.enum(PROJECT_CATEGORIES, { message: "Choose a category" }),
  description: z.string().trim().min(30, "Tell us a little more (30+ characters)").max(5000),
  budget: z.enum(BUDGETS, { message: "Choose a budget range" }),
  deadline: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? new Date(v) : null))
    .refine((d) => d === null || (!isNaN(d.getTime()) && d.getTime() > Date.now() - 86400000), "Pick a future date"),
  contactMethod: z.enum(["EMAIL", "PHONE", "WHATSAPP", "VIDEO_CALL"]),
  serviceId: optionalText(40),
  // Honeypot — must stay empty.
  website: z.string().max(0).optional(),
});

export const inquiryStatusSchema = z.enum([
  "NEW",
  "REVIEWED",
  "DISCUSSION",
  "PROPOSAL_SENT",
  "ACCEPTED",
  "IN_PROGRESS",
  "COMPLETED",
  "REJECTED",
]);

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: optionalText(24).optional(),
  mobile: indianMobile.optional(),
  company: optionalText(120),
  country: optionalText(60),
  address: optionalText(300),
  gstin: optionalText(20),
});

export const projectSchema = z.object({
  title: z.string().trim().min(2).max(140),
  slug: z
    .string()
    .trim()
    .max(140)
    .regex(/^[a-z0-9-]*$/, "Lowercase letters, numbers and dashes only"),
  summary: z.string().trim().min(10).max(300),
  description: z.string().trim().min(10).max(10000),
  categoryId: z.string().min(1, "Choose a category"),
  kind: z.enum(["PERSONAL", "CLIENT", "PROFESSIONAL"]),
  technologies: list,
  liveUrl: optionalUrl,
  githubUrl: optionalUrl,
  challenges: optionalText(5000),
  solutions: optionalText(5000),
  featured: checkbox,
  published: checkbox,
  order: int(0, 9999),
});

export const serviceSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(2000),
  technologies: list,
  deliverables: list,
  timeline: optionalText(80),
  startingPrice: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Math.round(Number(v) * 100)))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0 && v < 1e11), "Invalid price"),
  currency: z.enum(["INR", "USD"]),
  priceNote: optionalText(60),
  icon: z.string().trim().max(30),
  published: checkbox,
  order: int(0, 9999),
});

export const teamSchema = z.object({
  name: z.string().trim().min(2).max(80),
  role: z.string().trim().min(2).max(80),
  bio: z.string().trim().min(10).max(1000),
  skills: list,
  linkedin: optionalUrl,
  github: optionalUrl,
  published: checkbox,
  order: int(0, 9999),
});

export const testimonialSchema = z.object({
  clientName: z.string().trim().min(2).max(80),
  company: optionalText(120),
  projectName: optionalText(140),
  feedback: z.string().trim().min(20).max(1500),
  rating: int(1, 5),
  published: checkbox,
  order: int(0, 9999),
});

export const publicTestimonialSchema = z.object({
  clientName: z.string().trim().min(2).max(80),
  clientEmail: email,
  company: optionalText(120),
  projectName: optionalText(140),
  feedback: z.string().trim().min(20, "A few more words please (20+ characters)").max(1500),
  rating: int(1, 5),
  website: z.string().max(0).optional(),
});

export const skillSchema = z.object({
  name: z.string().trim().min(1).max(60),
  category: z.enum(["FRONTEND", "BACKEND", "LANGUAGES", "DATABASE", "CLOUD_DEVOPS", "TOOLS", "AI"]),
  professional: checkbox,
  order: int(0, 9999),
});

export const quotationItemSchema = z.object({
  description: z.string().trim().min(2).max(200),
  quantity: z.coerce.number().int().min(1).max(1000),
  unitPrice: z.coerce.number().min(0).max(1e9), // major units from the admin form
});

export const milestoneInputSchema = z.object({
  title: z.string().trim().min(2).max(120),
  kind: z.enum(["ADVANCE", "MILESTONE", "FINAL"]),
  percent: z.coerce.number().int().min(1).max(100),
  dueDate: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(v) : null)),
});

export const quotationSchema = z.object({
  inquiryId: z.string().optional(),
  clientId: z.string().min(1, "Choose a client"),
  title: z.string().trim().min(3).max(140),
  scope: z.string().trim().min(10).max(10000),
  currency: z.enum(["INR", "USD"]),
  taxPercent: z.coerce.number().int().min(0).max(40),
  validUntil: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(v) : null)),
  items: z.array(quotationItemSchema).min(1, "Add at least one line item").max(50),
  milestones: z.array(milestoneInputSchema).min(1, "Add a payment schedule").max(12),
});

export type QuotationInput = z.infer<typeof quotationSchema>;
