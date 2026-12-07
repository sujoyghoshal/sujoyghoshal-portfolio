import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Hero } from "@/components/sections/hero";
import { Stats } from "@/components/sections/stats";
import { About } from "@/components/sections/about";
import { SkillsGrid } from "@/components/sections/skills";
import { StackCharts } from "@/components/sections/stack-charts";
import { Services } from "@/components/sections/services";
import { ProjectGrid } from "@/components/sections/project-grid";
import { Team } from "@/components/sections/team";
import { Testimonials } from "@/components/sections/testimonials";
import { Contact } from "@/components/sections/contact";
import { SectionHeading } from "@/components/sections/section-heading";
import { getSettings } from "@/lib/settings";
import { getCategories, getProjects, getResumeData, getServices, getSkills, getSocialLinks, getTeam, getTestimonials } from "@/lib/content";
import { env } from "@/lib/env";
import { profilePhotoSource, resumeDownloadSource } from "@/lib/public-media";

export const revalidate = 3600;

export default async function HomePage() {
  const [s, projects, categories, services, team, testimonials, skills, resume, social] = await Promise.all([
    getSettings(),
    getProjects(),
    getCategories(),
    getServices(),
    getTeam(),
    getTestimonials(),
    getSkills(),
    getResumeData(),
    getSocialLinks(),
  ]);

  const technologies = Array.from(new Set(skills.filter((k) => ["LANGUAGES", "BACKEND", "FRONTEND", "AI", "DATABASE"].includes(k.category)).map((k) => k.name)));
  const profilePhoto = profilePhotoSource(s.branding.profilePhoto);
  const resumeDownload = resumeDownloadSource(s.resume.url);

  // Chart data — live counts from the database.
  const usage = new Map<string, string[]>();
  for (const p of projects) for (const t of p.technologies) usage.set(t, [...(usage.get(t) ?? []), p.title.split(" — ")[0]]);
  const techUsage = [...usage.entries()]
    .map(([label, titles]) => ({ label, value: titles.length, detail: titles.join(", ") }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))
    .slice(0, 10);
  const AREA: Record<string, string> = { FRONTEND: "Frontend", BACKEND: "Backend", LANGUAGES: "Languages", DATABASE: "Database", CLOUD_DEVOPS: "Cloud & DevOps", TOOLS: "Tools", AI: "AI & GenAI" };
  const skillsByArea = Object.entries(AREA)
    .map(([k, label]) => {
      const names = skills.filter((s) => s.category === k).map((s) => s.name);
      return { label, value: names.length, detail: names.join(", ") };
    })
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${env.siteUrl}/#person`,
        name: s.hero.name,
        jobTitle: "Java Full Stack Developer",
        image: profilePhoto ? new URL(profilePhoto, env.siteUrl).href : undefined,
        url: env.siteUrl,
        email: `mailto:${s.contact.email}`,
        address: { "@type": "PostalAddress", addressLocality: "Gurugram", addressRegion: "Haryana", addressCountry: "IN" },
        worksFor: { "@type": "Organization", name: "Capgemini" },
        alumniOf: resume.education.map((e) => ({ "@type": "CollegeOrUniversity", name: e.institution })),
        knowsAbout: skills.map((k) => k.name),
        sameAs: social.map((x) => x.url),
      },
      {
        "@type": "ProfessionalService",
        "@id": `${env.siteUrl}/#business`,
        name: s.general.brandName,
        slogan: s.general.tagline,
        url: env.siteUrl,
        founder: { "@id": `${env.siteUrl}/#person` },
        areaServed: "Worldwide",
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Services",
          itemListElement: services.map((x) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: x.title, description: x.description } })),
        },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Hero
        {...s.hero}
        photo={profilePhoto}
        resumeUrl={resumeDownload}
        resumeName={s.resume.fileName}
        availability={s.general.availability}
        availabilityText={s.general.availabilityText}
        tech={technologies}
      />
      <Stats items={s.stats.items} note={s.stats.note} />

      <section id="projects" className="work-section section">
        <div className="container-x">
          <SectionHeading eyebrow="Selected work" title="Projects that solve real problems.">
            <Link href="/projects" className="group inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-medium text-accent hover:bg-accent-soft">
              All projects <ArrowUpRight aria-hidden className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </SectionHeading>
          <ProjectGrid projects={projects} categories={categories.filter((c) => projects.some((p) => p.categoryId === c.id))} showcase />
        </div>
      </section>

      <Services services={services} />

      <About {...s.about} resumeUrl={resumeDownload} resumeName={s.resume.fileName} {...resume} />

      <section id="skills" className="section pt-0">
        <div className="container-x">
          <SectionHeading eyebrow="Technical skills" title="The stack I ship with." description="Taken straight from my resume and real project work." />
          <StackCharts techUsage={techUsage} skillsByArea={skillsByArea} />
          <SkillsGrid skills={skills} />
        </div>
      </section>

      {team.length > 0 && <Team members={team} />}

      <section id="testimonials" className="section">
        <div className="container-x">
          <SectionHeading eyebrow="Testimonials" title="Words from the people we build for." />
          <Testimonials items={testimonials} />
        </div>
      </section>

      <Contact email={s.contact.email} phone={s.contact.phone} location={s.contact.location} social={social} />
    </>
  );
}
