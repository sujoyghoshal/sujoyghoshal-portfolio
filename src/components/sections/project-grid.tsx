"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { ProjectCard, type ProjectCardData } from "./project-card";

export function ProjectGrid({ projects, categories }: { projects: ProjectCardData[]; categories: { name: string; slug: string }[] }) {
  const [filter, setFilter] = useState("all");
  const shown = useMemo(() => (filter === "all" ? projects : projects.filter((p) => p.category.slug === filter)), [filter, projects]);
  const tabs = [{ name: "All", slug: "all" }, ...categories];

  return (
    <>
      <div role="tablist" aria-label="Filter projects" className="mb-10 flex flex-wrap gap-2">
        {tabs.map((t) => {
          const count = t.slug === "all" ? projects.length : projects.filter((p) => p.category.slug === t.slug).length;
          const active = filter === t.slug;
          return (
            <button
              key={t.slug}
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(t.slug)}
              className={cn(
                "relative rounded-full border px-4 py-2 text-sm transition-colors",
                active ? "border-transparent text-bg" : "border-border text-muted hover:text-fg",
              )}
            >
              {active && <motion.span layoutId="filter-pill" className="absolute inset-0 -z-0 rounded-full bg-fg" transition={{ type: "spring", stiffness: 380, damping: 30 }} />}
              <span className="relative z-10">
                {t.name} <span className="font-mono text-[11px] opacity-60">{count}</span>
              </span>
            </button>
          );
        })}
      </div>
      <motion.ul layout className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {shown.map((p, i) => (
            <motion.li
              key={p.id}
              layout
              initial={{ opacity: 0, y: 30, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.5, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
            >
              <ProjectCard p={p} priority={i < 3} />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
      {shown.length === 0 && <p className="py-16 text-center text-sm text-muted">No projects in this category yet.</p>}
    </>
  );
}
