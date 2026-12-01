import "server-only";
import { cache } from "react";
import { unstable_cache, revalidateTag } from "next/cache";
import { z } from "zod";
import { db } from "./db";

/**
 * Typed site settings stored as JSON in `site_settings`.
 * Each key has a schema + default so the site renders before an admin edits anything.
 */
export const settingSchemas = {
  general: z.object({
    brandName: z.string().min(1).max(60),
    tagline: z.string().max(160),
    availability: z.enum(["available", "limited", "unavailable"]),
    availabilityText: z.string().max(80),
    allowRegistration: z.boolean(),
    stripeEnabled: z.boolean(),
    razorpayEnabled: z.boolean(),
  }),
  hero: z.object({
    heading: z.string().min(1).max(160),
    subheading: z.string().max(400),
    name: z.string().max(80),
    title: z.string().max(120),
    intro: z.string().max(400),
    location: z.string().max(80),
  }),
  about: z.object({
    intro: z.string().max(2000),
    journey: z.string().max(4000),
    currentRole: z.string().max(300),
  }),
  stats: z.object({
    items: z
      .array(z.object({ value: z.number().int().min(0).max(1_000_000), suffix: z.string().max(4), label: z.string().max(40) }))
      .max(6),
    note: z.string().max(80).optional(),
  }),
  contact: z.object({
    email: z.string().email(),
    phone: z.string().max(30),
    location: z.string().max(80),
  }),
  seo: z.object({
    title: z.string().max(70),
    description: z.string().max(170),
    keywords: z.string().max(300),
    ogImage: z.string().max(500).optional(),
  }),
  branding: z.object({
    logoUrl: z.string().max(500).optional(),
    profilePhoto: z.string().max(500),
  }),
  resume: z.object({
    url: z.string().max(500),
    fileName: z.string().max(120),
    updatedAt: z.string().optional(),
  }),
  invoice: z.object({
    legalName: z.string().max(120),
    address: z.string().max(300),
    taxId: z.string().max(40).optional(),
    footer: z.string().max(300).optional(),
  }),
} as const;

export type SettingKey = keyof typeof settingSchemas;
export type Settings = { [K in SettingKey]: z.infer<(typeof settingSchemas)[K]> };

export const defaultSettings: Settings = {
  general: {
    brandName: "Sujoy Ghoshal",
    tagline: "Building Digital Experiences That Drive Results.",
    availability: "available",
    availabilityText: "Available for freelance projects",
    allowRegistration: true,
    stripeEnabled: true,
    razorpayEnabled: true,
  },
  hero: {
    heading: "Turning Ideas Into Powerful Digital Experiences.",
    subheading:
      "I'm a Full-Stack Developer passionate about building scalable applications, modern websites and innovative digital products.",
    name: "Sujoy Ghoshal",
    title: "Java Full Stack Developer · Software Engineer at Capgemini",
    intro:
      "I build end-to-end web applications with Java 17, Spring Boot, React.js, Node.js and TypeScript — plus GenAI features like RAG assistants — and lead a small freelance team that ships them for clients.",
    location: "Gurugram, India",
  },
  about: {
    intro:
      "Certified Java Full Stack Developer and Software Engineer at Capgemini. I build end-to-end web apps with Java 17, Spring Boot, Spring Data JPA, React.js, Node.js and TypeScript on MySQL, PostgreSQL and MongoDB.",
    journey:
      "I studied engineering at Chitkara University (2021 – 2025) and joined Capgemini in June 2025, where I work for telecom clients LG, Nokia and TAS on the 5G NR RAN Layer 2 (PDCP) stack. Alongside that I build full-stack products — a GenAI RAG assistant for 5G specifications, a MERN e-commerce site, and a car showroom management system delivered for a freelance client.",
    currentRole: "Software Engineer at Capgemini — 5G NR RAN, Layer 2 (PDCP)",
  },
  stats: {
    items: [
      { value: 10, suffix: "+", label: "Projects Delivered" },
      { value: 10, suffix: "+", label: "Happy Clients" },
      { value: 4, suffix: "", label: "Team Members" },
      { value: 100, suffix: "%", label: "Commitment to Quality" },
    ],
    note: "Full-Stack Development",
  },
  contact: {
    email: "sujoyghoshal.s@gmail.com",
    phone: "+91 8927673775",
    location: "Gurugram, Haryana, India",
  },
  seo: {
    title: "Sujoy Ghoshal — Full-Stack Developer & Freelance Studio",
    description:
      "Java Full Stack Developer building scalable web applications and GenAI (RAG) features with Spring Boot, React, Node.js and TypeScript. Hire Sujoy Ghoshal and team.",
    keywords: "Sujoy Ghoshal, full stack developer, Java, Spring Boot, React, Next.js, freelance developer India",
  },
  branding: {
    profilePhoto: "/images/profile.jpg",
  },
  resume: {
    url: "/resume/Sujoy_Ghoshal_Resume.pdf",
    fileName: "Sujoy_Ghoshal_Resume.pdf",
  },
  invoice: {
    legalName: "Sujoy Ghoshal",
    address: "Gurugram, Haryana, India",
    footer: "Thank you for your business.",
  },
};

export const SETTINGS_TAG = "site-settings";

const loadAll = unstable_cache(
  async (): Promise<Settings> => {
    const rows = await db.siteSetting.findMany();
    const out = structuredClone(defaultSettings) as Settings;
    for (const row of rows) {
      const key = row.key as SettingKey;
      if (!(key in settingSchemas)) continue;
      const parsed = settingSchemas[key].safeParse({ ...(defaultSettings[key] as object), ...(row.value as object) });
      if (parsed.success) (out as Record<string, unknown>)[key] = parsed.data;
    }
    return out;
  },
  ["site-settings"],
  { tags: [SETTINGS_TAG], revalidate: 3600 },
);

/** Falls back to defaults if the DB is unreachable (e.g. during first build). */
export const getSettings = cache(async (): Promise<Settings> => {
  try {
    return await loadAll();
  } catch (e) {
    console.error("[settings] falling back to defaults:", (e as Error).message);
    return defaultSettings;
  }
});

export async function saveSetting<K extends SettingKey>(key: K, value: Settings[K]) {
  const data = settingSchemas[key].parse(value);
  await db.siteSetting.upsert({
    where: { key },
    create: { key, value: data as object },
    update: { value: data as object },
  });
  revalidateTag(SETTINGS_TAG);
}
