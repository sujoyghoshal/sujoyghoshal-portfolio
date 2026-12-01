"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/rbac";
import { revalidateContent } from "@/lib/content";
import { saveSetting, settingSchemas, getSettings, type SettingKey } from "@/lib/settings";
import { uploadPublic, UploadError } from "@/lib/storage";
import { audit } from "@/lib/audit";
import { slugify } from "@/lib/utils";
import { projectSchema, serviceSchema, skillSchema, teamSchema, testimonialSchema } from "@/lib/validators";
import { fieldErrors, formObject } from "./_util";
import type { ActionState } from "@/components/dashboard/action-form";

const file = (fd: FormData, name: string) => {
  const f = fd.get(name);
  return f instanceof File && f.size > 0 ? f : null;
};

async function tryUpload<T>(fn: () => Promise<T>): Promise<T | ActionState> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof UploadError) return { message: e.message };
    throw e;
  }
}
const isState = (x: unknown): x is ActionState => typeof x === "object" && x !== null && "message" in x;

function done(path: string, message = "Saved.") {
  revalidateContent();
  revalidatePath(path);
  return { ok: true, message };
}

// ───────────── Portfolio projects ─────────────

export async function saveProject(id: string | null, _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = projectSchema.safeParse(formObject(fd));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fix the highlighted fields." };
  const d = parsed.data;
  const slug = d.slug || slugify(d.title);

  const existing = id ? await db.project.findUniqueOrThrow({ where: { id } }) : null;
  let coverImage = existing?.coverImage ?? null;
  const images = [...(existing?.images ?? [])].filter((src) => !fd.getAll("removeImage").includes(src));
  if (fd.get("removeCover") === "on") coverImage = null;

  const cover = file(fd, "cover");
  if (cover) {
    const r = await tryUpload(() => uploadPublic(cover, "image", "projects"));
    if (isState(r)) return r;
    coverImage = r;
  }
  for (const g of fd.getAll("gallery")) {
    if (!(g instanceof File) || g.size === 0) continue;
    const r = await tryUpload(() => uploadPublic(g, "image", "projects"));
    if (isState(r)) return r;
    images.push(r);
  }

  const data = { ...d, slug, coverImage, images };
  try {
    const p = id ? await db.project.update({ where: { id }, data }) : await db.project.create({ data });
    await audit(id ? "project.update" : "project.create", "project", p.id, admin.id);
    revalidateContent();
    if (!id) return { ok: true, message: "Project created.", redirect: `/admin/projects/${p.id}` };
    revalidatePath(`/admin/projects/${id}`);
    return { ok: true, message: "Project saved." };
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { errors: { slug: ["This slug is already used."] } };
    throw e;
  }
}

export async function deleteProject(id: string) {
  const admin = await requireAdmin();
  await db.project.delete({ where: { id } });
  await audit("project.delete", "project", id, admin.id);
  revalidateContent();
  redirect("/admin/projects");
}

export async function saveCategory(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = String(fd.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 40) return { message: "Enter a category name (2–40 chars)." };
  try {
    await db.projectCategory.create({ data: { name, slug: slugify(name), order: Number(fd.get("order") ?? 99) || 99 } });
  } catch {
    return { message: "That category already exists." };
  }
  return done("/admin/projects", "Category added.");
}

export async function deleteCategory(id: string) {
  await requireAdmin();
  const count = await db.project.count({ where: { categoryId: id } });
  if (count === 0) await db.projectCategory.delete({ where: { id } });
  revalidateContent();
  revalidatePath("/admin/projects");
}

// ───────────── Services ─────────────

export async function saveService(id: string | null, _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = serviceSchema.safeParse(formObject(fd));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fix the highlighted fields." };
  const data = parsed.data;
  if (id) await db.service.update({ where: { id }, data });
  else {
    let slug = slugify(data.title);
    if (await db.service.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
    await db.service.create({ data: { ...data, slug } });
  }
  await audit(id ? "service.update" : "service.create", "service", id, admin.id);
  return done("/admin/services", id ? "Service saved." : "Service added.");
}

export async function deleteService(id: string) {
  await requireAdmin();
  await db.service.delete({ where: { id } });
  revalidateContent();
  revalidatePath("/admin/services");
}

// ───────────── Team ─────────────

export async function saveTeamMember(id: string | null, _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = teamSchema.safeParse(formObject(fd));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fix the highlighted fields." };
  let photo: string | null | undefined = undefined;
  const f = file(fd, "photo");
  if (f) {
    const r = await tryUpload(() => uploadPublic(f, "image", "team"));
    if (isState(r)) return r;
    photo = r;
  } else if (fd.get("removePhoto") === "on") photo = null;
  const data = { ...parsed.data, ...(photo !== undefined ? { photo } : {}) };
  if (id) await db.teamMember.update({ where: { id }, data });
  else await db.teamMember.create({ data });
  await audit(id ? "team.update" : "team.create", "team_member", id, admin.id);
  return done("/admin/team", id ? "Team member saved." : "Team member added.");
}

export async function deleteTeamMember(id: string) {
  await requireAdmin();
  await db.teamMember.delete({ where: { id } });
  revalidateContent();
  revalidatePath("/admin/team");
}

// ───────────── Testimonials ─────────────

export async function saveTestimonial(id: string | null, _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = testimonialSchema.safeParse(formObject(fd));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fix the highlighted fields." };
  let clientPhoto: string | null | undefined = undefined;
  const f = file(fd, "photo");
  if (f) {
    const r = await tryUpload(() => uploadPublic(f, "image", "testimonials"));
    if (isState(r)) return r;
    clientPhoto = r;
  }
  const data = { ...parsed.data, ...(clientPhoto !== undefined ? { clientPhoto } : {}) };
  if (id) await db.testimonial.update({ where: { id }, data });
  else await db.testimonial.create({ data });
  await audit(id ? "testimonial.update" : "testimonial.create", "testimonial", id, admin.id);
  return done("/admin/testimonials", id ? "Testimonial saved." : "Testimonial added.");
}

export async function toggleTestimonial(id: string) {
  await requireAdmin();
  const t = await db.testimonial.findUniqueOrThrow({ where: { id } });
  await db.testimonial.update({ where: { id }, data: { published: !t.published } });
  revalidateContent();
  revalidatePath("/admin/testimonials");
}

export async function deleteTestimonial(id: string) {
  await requireAdmin();
  await db.testimonial.delete({ where: { id } });
  revalidateContent();
  revalidatePath("/admin/testimonials");
}

// ───────────── Skills ─────────────

export async function saveSkill(id: string | null, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = skillSchema.safeParse(formObject(fd));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fix the highlighted fields." };
  try {
    if (id) await db.skill.update({ where: { id }, data: parsed.data });
    else await db.skill.create({ data: parsed.data });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { message: "That skill already exists in this category." };
    throw e;
  }
  return done("/admin/skills", id ? "Skill saved." : "Skill added.");
}

export async function deleteSkill(id: string) {
  await requireAdmin();
  await db.skill.delete({ where: { id } });
  revalidateContent();
  revalidatePath("/admin/skills");
}

// ───────────── Resume entries (experience / education / certifications / achievements) ─────────────

const lines = (s: string) =>
  s
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
const csv = (s: string) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

const experienceSchema = z.object({
  company: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(120),
  logoUrl: z.string().trim().max(500).optional(),
  location: z.string().trim().max(120).optional(),
  startDate: z.string().min(7),
  endDate: z.string().optional(),
  summary: z.string().trim().max(500).optional(),
  highlights: z.string().max(6000),
  tech: z.string().max(1000),
  order: z.coerce.number().int().min(0).max(999),
});

export async function saveExperience(id: string | null, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = experienceSchema.safeParse(formObject(fd));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fix the highlighted fields." };
  const d = parsed.data;
  const data = {
    company: d.company,
    role: d.role,
    logoUrl: d.logoUrl || null,
    location: d.location || null,
    startDate: new Date(d.startDate.length === 7 ? `${d.startDate}-01` : d.startDate),
    endDate: d.endDate ? new Date(d.endDate.length === 7 ? `${d.endDate}-01` : d.endDate) : null,
    summary: d.summary || null,
    highlights: lines(d.highlights),
    tech: csv(d.tech),
    order: d.order,
  };
  if (id) await db.experience.update({ where: { id }, data });
  else await db.experience.create({ data });
  return done("/admin/resume", "Experience saved.");
}

const educationSchema = z.object({
  institution: z.string().trim().min(1).max(160),
  degree: z.string().trim().min(1).max(160),
  location: z.string().trim().max(120).optional(),
  startYear: z.coerce.number().int().min(1950).max(2100),
  endYear: z.string().optional(),
  grade: z.string().trim().max(60).optional(),
  order: z.coerce.number().int().min(0).max(999),
});

export async function saveEducation(id: string | null, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = educationSchema.safeParse(formObject(fd));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fix the highlighted fields." };
  const d = parsed.data;
  const data = { ...d, location: d.location || null, grade: d.grade || null, endYear: d.endYear ? Number(d.endYear) : null };
  if (id) await db.education.update({ where: { id }, data });
  else await db.education.create({ data });
  return done("/admin/resume", "Education saved.");
}

const simpleSchema = z.object({
  name: z.string().trim().min(1).max(200),
  issuer: z.string().trim().max(120).optional(),
  url: z.string().trim().max(500).optional(),
  order: z.coerce.number().int().min(0).max(999),
});

export async function saveCertification(id: string | null, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = simpleSchema.safeParse(formObject(fd));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fix the highlighted fields." };
  const d = parsed.data;
  if (d.url && !/^https?:\/\//.test(d.url)) return { errors: { url: ["Must start with https://"] } };
  const data = { name: d.name, issuer: d.issuer || null, url: d.url || null, order: d.order };
  if (id) await db.certification.update({ where: { id }, data });
  else await db.certification.create({ data });
  return done("/admin/resume", "Certification saved.");
}

export async function saveAchievement(id: string | null, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = simpleSchema.pick({ name: true, order: true }).safeParse(formObject(fd));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fix the highlighted fields." };
  const data = { title: parsed.data.name, order: parsed.data.order };
  if (id) await db.achievement.update({ where: { id }, data });
  else await db.achievement.create({ data });
  return done("/admin/resume", "Achievement saved.");
}

export async function deleteResumeEntry(kind: "experience" | "education" | "certification" | "achievement", id: string) {
  await requireAdmin();
  if (kind === "experience") await db.experience.delete({ where: { id } });
  if (kind === "education") await db.education.delete({ where: { id } });
  if (kind === "certification") await db.certification.delete({ where: { id } });
  if (kind === "achievement") await db.achievement.delete({ where: { id } });
  revalidateContent();
  revalidatePath("/admin/resume");
}

// ───────────── Social links ─────────────

const socialSchema = z.object({
  platform: z.string().trim().toLowerCase().min(1).max(30),
  url: z.string().trim().max(500).regex(/^(https?:\/\/|mailto:)/, "Must start with https:// or mailto:"),
  order: z.coerce.number().int().min(0).max(999),
  enabled: z.string().optional(),
});

export async function saveSocial(id: string | null, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = socialSchema.safeParse(formObject(fd));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fix the highlighted fields." };
  const data = { ...parsed.data, enabled: parsed.data.enabled === "on" };
  try {
    if (id) await db.socialLink.update({ where: { id }, data });
    else await db.socialLink.create({ data });
  } catch {
    return { message: "A link for that platform already exists." };
  }
  return done("/admin/content", "Social link saved.");
}

export async function deleteSocial(id: string) {
  await requireAdmin();
  await db.socialLink.delete({ where: { id } });
  revalidateContent();
  revalidatePath("/admin/content");
}

// ───────────── Settings (JSON documents) ─────────────

const booleanKeys = new Set(["allowRegistration", "stripeEnabled", "razorpayEnabled"]);

export async function saveSettings(key: SettingKey, _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const current = (await getSettings())[key] as Record<string, unknown>;
  let next: Record<string, unknown>;

  if (key === "stats") {
    const items = [0, 1, 2, 3, 4, 5]
      .map((i) => ({ value: Number(fd.get(`value_${i}`)), suffix: String(fd.get(`suffix_${i}`) ?? ""), label: String(fd.get(`label_${i}`) ?? "").trim() }))
      .filter((x) => x.label && Number.isFinite(x.value));
    next = { items, note: String(fd.get("note") ?? "") };
  } else {
    next = { ...current };
    for (const [k, v] of Object.entries(formObject(fd))) if (k in current || k in (settingSchemas[key].shape as object)) next[k] = v;
    for (const k of booleanKeys) if (k in current) next[k] = fd.get(k) === "on";
  }
  const parsed = settingSchemas[key].safeParse(next);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fix the highlighted fields." };
  await saveSetting(key, parsed.data as never);
  await audit("settings.update", "site_setting", key, admin.id);
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved." };
}

// ───────────── Media: resume, profile photo, logo ─────────────

export async function uploadMedia(kind: "resume" | "photo" | "logo", _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const f = file(fd, "file");
  if (!f) return { message: "Choose a file to upload." };
  const r = await tryUpload(() => uploadPublic(f, kind === "resume" ? "pdf" : "image", kind));
  if (isState(r)) return r;
  const s = await getSettings();
  if (kind === "resume") {
    const fileName = String(fd.get("fileName") || s.resume.fileName).replace(/[^\w.-]+/g, "_");
    await saveSetting("resume", { url: r, fileName: fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`, updatedAt: new Date().toISOString() });
  } else if (kind === "photo") {
    await saveSetting("branding", { ...s.branding, profilePhoto: r });
  } else {
    await saveSetting("branding", { ...s.branding, logoUrl: r });
  }
  await audit(`media.${kind}`, "site_setting", kind, admin.id, { url: r });
  revalidatePath("/", "layout");
  return { ok: true, message: kind === "resume" ? "Resume replaced — the download buttons now serve the new file." : "Uploaded." };
}
