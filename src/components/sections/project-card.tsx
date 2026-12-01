"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SpotlightCard } from "@/components/motion/primitives";
import { GithubIcon } from "@/components/brand/social-icons";

export type ProjectCardData = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  technologies: string[];
  coverImage: string | null;
  liveUrl: string | null;
  githubUrl: string | null;
  kind: string;
  category: { name: string; slug: string };
};

/** Generated "code window" cover used until a real screenshot is uploaded — never a fake screenshot. */
function GeneratedCover({ slug, tech }: { slug: string; tech: string[] }) {
  return (
    <div className="bg-grid relative flex h-full w-full flex-col overflow-hidden bg-bg-2">
      <div className="absolute -right-16 -top-16 size-56 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--fg)_14%,transparent),transparent_70%)] transition-transform duration-700 group-hover:scale-125" />
      <div className="flex items-center gap-1.5 border-b border-border px-4 py-3">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-2.5 rounded-full border border-border" />
        ))}
        <span className="ml-3 truncate font-mono text-[11px] text-muted">~/{slug}</span>
      </div>
      <div className="flex flex-1 flex-col justify-end gap-2 p-5 font-mono text-[11px] leading-relaxed text-muted">
        {tech.slice(0, 4).map((t, i) => (
          <p key={t} className="truncate transition-transform duration-500 group-hover:translate-x-1" style={{ transitionDelay: `${i * 40}ms` }}>
            <span className="text-fg/40">{String(i + 1).padStart(2, "0")}</span> import <span className="text-fg">{t}</span>
          </p>
        ))}
        <p>
          <span className="text-fg/40">{String(Math.min(tech.length, 4) + 1).padStart(2, "0")}</span> <span className="inline-block h-3 w-1.5 translate-y-0.5 animate-pulse bg-fg/70" />
        </p>
      </div>
    </div>
  );
}

export function ProjectCard({ p, priority }: { p: ProjectCardData; priority?: boolean }) {
  return (
    <SpotlightCard className="card h-full" tilt={false}>
      <Link href={`/projects/${p.slug}`} className="flex h-full flex-col" data-cursor="View">
        <div className="relative aspect-[16/10] overflow-hidden rounded-t-[inherit] border-b border-border">
          <div className="h-full w-full transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.04]">
            {p.coverImage ? (
              <Image src={p.coverImage} alt={`${p.title} screenshot`} fill sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover grayscale" priority={priority} />
            ) : (
              <GeneratedCover slug={p.slug} tech={p.technologies} />
            )}
          </div>
          <div className="absolute bottom-4 right-4 flex gap-1.5">
            <span className="glass rounded-full border border-border px-2.5 py-1 text-[11px]">{p.category.name}</span>
            {p.kind === "CLIENT" && <span className="rounded-full bg-fg px-2.5 py-1 text-[11px] text-bg">Client project</span>}
          </div>
        </div>
        <div className="flex flex-1 flex-col p-6">
          <div className="flex items-start justify-between gap-4">
            <h3 className="font-display text-xl font-semibold tracking-tight">{p.title}</h3>
            <ArrowUpRight className="mt-1 size-5 shrink-0 text-muted transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg" />
          </div>
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{p.summary}</p>
          <ul className="mt-auto flex flex-wrap gap-1.5 pt-5">
            {p.technologies.slice(0, 5).map((t) => (
              <li key={t} className="rounded-full border border-border px-2.5 py-1 font-mono text-[11px] text-muted">
                {t}
              </li>
            ))}
            {p.technologies.length > 5 && <li className="px-1 py-1 font-mono text-[11px] text-muted">+{p.technologies.length - 5}</li>}
          </ul>
          {(p.githubUrl || p.liveUrl) && (
            <div className="mt-4 flex gap-4 text-xs text-muted">
              {p.githubUrl && (
                <span className="inline-flex items-center gap-1.5">
                  <GithubIcon className="size-3.5" /> Code
                </span>
              )}
              {p.liveUrl && <span className="inline-flex items-center gap-1.5">● Live demo</span>}
            </div>
          )}
        </div>
      </Link>
    </SpotlightCard>
  );
}
