"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SpotlightCard } from "@/components/motion/primitives";
import { GithubIcon } from "@/components/brand/social-icons";
import { cn } from "@/lib/utils";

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

const accents: Record<string, string> = { backend: "tile-teal", "e-commerce": "tile-coral", frontend: "tile-coral" };

/** Generated "code window" cover used until a real screenshot is uploaded — never a fake screenshot. */
function GeneratedCover({ slug, tech }: { slug: string; tech: string[] }) {
  return (
    <div className="bg-grid relative flex h-full w-full flex-col overflow-hidden bg-card/65">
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

export function ProjectCard({ p, priority, showcase }: { p: ProjectCardData; priority?: boolean; showcase?: boolean }) {
  return (
    <SpotlightCard className={cn("card h-full transition-[border-color,box-shadow] hover:border-accent/35 hover:shadow-lg hover:shadow-accent/8", accents[p.category.slug] ?? "tile-violet")} tilt={false}>
      <Link href={`/projects/${p.slug}`} className="relative flex h-full flex-col focus-visible:outline-offset-[-3px]">
        <div className={cn("project-art relative aspect-[16/10] overflow-hidden border-b border-border p-3 sm:p-4", showcase && "sm:aspect-[16/9]")}>
          <div className={cn("relative h-full w-full overflow-hidden rounded-xl border border-white/25 shadow-lg transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.025]", p.coverImage?.startsWith("/images/projects/") && "project-art-tinted")}>
            {p.coverImage ? (
              <Image src={p.coverImage} alt={`${p.title} project cover`} fill sizes={showcase ? "(min-width: 640px) 50vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"} className="object-cover" priority={priority} />
            ) : (
              <GeneratedCover slug={p.slug} tech={p.technologies} />
            )}
          </div>
        </div>
        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--tile-accent)]">
            {p.category.name}{p.kind === "CLIENT" && " · Client project"}
          </p>
          <div className="flex items-start justify-between gap-4">
            <h3 className="font-display text-xl font-bold tracking-tight sm:text-2xl">{p.title}</h3>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--tile-soft)] text-[var(--tile-accent)]">
              <ArrowUpRight aria-hidden className="size-5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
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
