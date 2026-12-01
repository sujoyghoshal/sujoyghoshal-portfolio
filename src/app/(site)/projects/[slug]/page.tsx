import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ExternalLink } from "lucide-react";
import { getProjectBySlug, getProjects } from "@/lib/content";
import { Reveal, TextReveal } from "@/components/motion/primitives";
import { GithubIcon } from "@/components/brand/social-icons";
import { env } from "@/lib/env";

export const revalidate = 3600;

export async function generateStaticParams() {
  const projects = await getProjects();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProjectBySlug(slug);
  if (!p) return { title: "Project not found" };
  return {
    title: p.title,
    description: p.summary,
    alternates: { canonical: `/projects/${p.slug}` },
    openGraph: { title: p.title, description: p.summary, images: p.coverImage ? [p.coverImage] : undefined, type: "article" },
  };
}

const KIND = { PERSONAL: "Personal project", CLIENT: "Client project", PROFESSIONAL: "Professional work" } as const;

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [p, all] = await Promise.all([getProjectBySlug(slug), getProjects()]);
  if (!p) notFound();
  const idx = all.findIndex((x) => x.id === p.id);
  const next = all.length > 1 ? all[(idx + 1) % all.length] : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: p.title,
    description: p.summary,
    url: `${env.siteUrl}/projects/${p.slug}`,
    keywords: p.technologies.join(", "),
    author: { "@id": `${env.siteUrl}/#person` },
    image: p.coverImage ?? undefined,
  };

  return (
    <article className="pt-32">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="container-x">
        <Link href="/projects" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
          <ArrowLeft className="size-4" /> All projects
        </Link>
        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Reveal>
              <p className="eyebrow mb-5">
                {p.category.name} · {KIND[p.kind]}
              </p>
            </Reveal>
            <TextReveal as="h1" text={p.title} className="font-display text-4xl font-semibold leading-[1.02] tracking-tight md:text-6xl" />
            <Reveal delay={0.15}>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">{p.summary}</p>
            </Reveal>
          </div>
          <Reveal delay={0.2} className="flex flex-col gap-3 lg:col-span-4 lg:items-end lg:justify-end">
            {p.liveUrl && (
              <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-fg px-6 text-sm font-medium text-bg">
                Live demo <ExternalLink className="size-4" />
              </a>
            )}
            {p.githubUrl && (
              <a href={p.githubUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full border border-border px-6 text-sm">
                <GithubIcon className="size-4" /> View source
              </a>
            )}
          </Reveal>
        </div>

        {p.coverImage && (
          <Reveal className="mt-14">
            <div className="relative aspect-[16/9] overflow-hidden rounded-3xl border border-border">
              <Image src={p.coverImage} alt={`${p.title} screenshot`} fill priority sizes="100vw" className="object-cover grayscale" />
            </div>
          </Reveal>
        )}

        <div className="mt-16 grid gap-12 border-t border-border pt-12 lg:grid-cols-12">
          <aside className="lg:col-span-4">
            <p className="mb-4 font-mono text-xs uppercase tracking-widest text-muted">Technology</p>
            <ul className="flex flex-wrap gap-2">
              {p.technologies.map((t) => (
                <li key={t} className="rounded-full border border-border px-3 py-1.5 font-mono text-xs">
                  {t}
                </li>
              ))}
            </ul>
          </aside>
          <div className="space-y-12 lg:col-span-8">
            <Reveal>
              <h2 className="mb-4 font-display text-2xl font-semibold">Overview</h2>
              <div className="prose-sg">
                {p.description.split(/\n\n+/).map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </Reveal>
            {(p.challenges || p.solutions) && (
              <div className="grid gap-4 md:grid-cols-2">
                {p.challenges && (
                  <Reveal className="card p-6">
                    <h2 className="mb-3 font-display text-lg font-semibold">Challenges</h2>
                    <div className="prose-sg text-sm">
                      {p.challenges.split(/\n\n+/).map((x, i) => (
                        <p key={i}>{x}</p>
                      ))}
                    </div>
                  </Reveal>
                )}
                {p.solutions && (
                  <Reveal className={`card p-6 ${p.challenges ? "" : "md:col-span-2"}`} delay={0.1}>
                    <h2 className="mb-3 font-display text-lg font-semibold">Solution</h2>
                    <div className="prose-sg text-sm">
                      {p.solutions.split(/\n\n+/).map((x, i) => (
                        <p key={i}>{x}</p>
                      ))}
                    </div>
                  </Reveal>
                )}
              </div>
            )}
          </div>
        </div>

        {p.images.length > 0 && (
          <div className="mt-16 grid gap-5 md:grid-cols-2">
            {p.images.map((src, i) => (
              <Reveal key={src} delay={(i % 2) * 0.1}>
                <div className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-border">
                  <Image src={src} alt={`${p.title} screenshot ${i + 1}`} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover grayscale transition duration-700 group-hover:scale-105" />
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </div>

      {next && next.id !== p.id && (
        <Link href={`/projects/${next.slug}`} className="group mt-24 block border-t border-border py-16 md:py-24" data-cursor="Next">
          <div className="container-x flex items-end justify-between gap-6">
            <div>
              <p className="eyebrow mb-4">Next project</p>
              <p className="font-display text-3xl font-semibold tracking-tight transition-transform duration-500 group-hover:translate-x-3 md:text-6xl">{next.title}</p>
            </div>
            <ArrowUpRight className="size-10 shrink-0 transition-transform duration-500 group-hover:-translate-y-2 group-hover:translate-x-2 md:size-16" />
          </div>
        </Link>
      )}
    </article>
  );
}
