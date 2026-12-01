import "server-only";
import { unstable_cache, revalidateTag, revalidatePath } from "next/cache";
import { db } from "./db";

export const CONTENT_TAG = "content";

function cached<T>(name: string, fn: () => Promise<T>, fallback: T) {
  const c = unstable_cache(fn, [name], { tags: [CONTENT_TAG], revalidate: 3600 });
  return async (): Promise<T> => {
    try {
      return await c();
    } catch (e) {
      console.error(`[content:${name}]`, (e as Error).message);
      return fallback;
    }
  };
}

export const getProjects = cached(
  "projects",
  () => db.project.findMany({ where: { published: true }, include: { category: true }, orderBy: [{ order: "asc" }, { createdAt: "desc" }] }),
  [],
);
export const getCategories = cached("categories", () => db.projectCategory.findMany({ orderBy: { order: "asc" } }), []);
export const getServices = cached("services", () => db.service.findMany({ where: { published: true }, orderBy: { order: "asc" } }), []);
export const getTeam = cached("team", () => db.teamMember.findMany({ where: { published: true }, orderBy: { order: "asc" } }), []);
export const getTestimonials = cached(
  "testimonials",
  () => db.testimonial.findMany({ where: { published: true }, orderBy: [{ order: "asc" }, { createdAt: "desc" }], omit: { clientEmail: true } }),
  [],
);
export const getSocialLinks = cached("social", () => db.socialLink.findMany({ where: { enabled: true }, orderBy: { order: "asc" } }), []);
export const getResumeData = cached(
  "resume",
  async () => {
    const [experience, education, certifications, achievements] = await Promise.all([
      db.experience.findMany({ orderBy: [{ order: "asc" }, { startDate: "desc" }] }),
      db.education.findMany({ orderBy: [{ order: "asc" }, { startYear: "desc" }] }),
      db.certification.findMany({ orderBy: { order: "asc" } }),
      db.achievement.findMany({ orderBy: { order: "asc" } }),
    ]);
    return { experience, education, certifications, achievements };
  },
  { experience: [], education: [], certifications: [], achievements: [] },
);

/**
 * Skills with an evidence-based indicator instead of invented percentages:
 * how many published projects use the skill, and whether it's used professionally.
 */
export const getSkills = cached(
  "skills",
  async () => {
    const [skills, projects] = await Promise.all([
      db.skill.findMany({ orderBy: [{ category: "asc" }, { order: "asc" }] }),
      db.project.findMany({ where: { published: true }, select: { title: true, technologies: true } }),
    ]);
    const norm = (s: string) => s.toLowerCase().replace(/[.\s]/g, "").replace(/js$/, "");
    return skills.map((s) => {
      const used = projects.filter((p) => p.technologies.some((t) => norm(t) === norm(s.name) || norm(t).startsWith(norm(s.name) + "(")));
      return { ...s, projectCount: used.length, projectTitles: used.map((p) => p.title) };
    });
  },
  [],
);

export const getProjectBySlug = (slug: string) =>
  unstable_cache(() => db.project.findFirst({ where: { slug, published: true }, include: { category: true } }), ["project", slug], {
    tags: [CONTENT_TAG],
    revalidate: 3600,
  })().catch(() => null);

export function revalidateContent() {
  revalidateTag(CONTENT_TAG);
  revalidatePath("/", "layout");
}
