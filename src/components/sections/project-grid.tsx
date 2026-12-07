"use client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useId, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { ProjectCard, type ProjectCardData } from "./project-card";

export function ProjectGrid({ projects, categories, showcase = false }: {
  projects: ProjectCardData[]; categories: { name: string; slug: string }[]; showcase?: boolean;
}) {
  const [filter, setFilter] = useState("all");
  const shown = useMemo(() => (filter === "all" ? projects : projects.filter((p) => p.category.slug === filter)), [filter, projects]);
  const tabs = [{ name: "All", slug: "all" }, ...categories];
  const pill = useId();
  const reduceMotion = useReducedMotion();

  return (
    <>
      <div role="group" aria-label="Filter projects" className="mb-7 flex flex-wrap gap-2">
        {tabs.map((t) => {
          const count = t.slug === "all" ? projects.length : projects.filter((p) => p.category.slug === t.slug).length;
          const active = filter === t.slug;
          return (
            <button
              key={t.slug}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(t.slug)}
              className={cn(
                "relative min-h-11 cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                active ? "border-transparent text-accent-fg" : "border-border bg-card text-muted hover:text-accent",
              )}
            >
              {active && <motion.span aria-hidden layoutId={pill} className="absolute inset-0 rounded-full bg-accent" transition={{ type: "spring", stiffness: 380, damping: 30 }} />}
              <span className="relative z-10">
                {t.name} <span className="font-mono text-[11px] opacity-60">{count}</span>
              </span>
            </button>
          );
        })}
      </div>
      <motion.ul layout={!reduceMotion} className={cn("grid gap-5 sm:grid-cols-2", !showcase && "lg:grid-cols-3")}>
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((p, i) => (
            <motion.li
              key={p.id}
              className="min-w-0"
              layout={!reduceMotion}
              initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: reduceMotion ? 0 : 0.35, delay: reduceMotion ? 0 : Math.min(i, 5) * 0.035, ease: [0.22, 1, 0.36, 1] }}
            >
              <ProjectCard p={p} showcase={showcase} priority={!showcase && i === 0} />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
      <p className="sr-only" role="status">{shown.length} {shown.length === 1 ? "project" : "projects"} shown</p>
      {shown.length === 0 && <p className="py-16 text-center text-sm text-muted">No projects in this category yet.</p>}
    </>
  );
}
