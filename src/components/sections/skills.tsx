"use client";
import { motion } from "framer-motion";
import { Brain, Briefcase, Cloud, Code2, Database, Layout, Server, Wrench } from "lucide-react";
import { SpotlightCard, Stagger, StaggerItem } from "@/components/motion/primitives";

type Skill = { id: string; name: string; category: string; professional: boolean; projectCount: number; projectTitles: string[] };

const META: Record<string, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  FRONTEND: { label: "Frontend Development", icon: Layout },
  BACKEND: { label: "Backend Development", icon: Server },
  LANGUAGES: { label: "Programming Languages", icon: Code2 },
  DATABASE: { label: "Database", icon: Database },
  CLOUD_DEVOPS: { label: "Cloud & DevOps", icon: Cloud },
  AI: { label: "AI & GenAI", icon: Brain },
  TOOLS: { label: "Tools & Technologies", icon: Wrench },
};

/**
 * Proficiency is shown as *evidence*, not invented percentages:
 * the bar fills by the number of portfolio projects that use the skill,
 * and a badge marks skills used in professional (employment) work.
 */
export function SkillsGrid({ skills }: { skills: Skill[] }) {
  const max = Math.max(1, ...skills.map((s) => s.projectCount));
  const groups = Object.keys(META)
    .map((k) => ({ key: k, ...META[k], items: skills.filter((s) => s.category === k) }))
    .filter((g) => g.items.length);

  return (
    <>
      <Stagger className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {groups.map(({ key, label, icon: Icon, items }) => (
          <StaggerItem key={key}>
            <SpotlightCard className="card h-full p-6">
              <div className="mb-6 flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl border border-border bg-bg-2">
                  <Icon className="size-5" />
                </span>
                <h3 className="font-display text-lg font-semibold">{label}</h3>
              </div>
              <ul className="space-y-3.5">
                {items.map((s, i) => (
                  <li key={s.id} title={s.projectTitles.length ? `Used in: ${s.projectTitles.join(", ")}` : undefined}>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                      <span className="flex items-center gap-2">
                        {s.name}
                        {s.professional && (
                          <Briefcase className="size-3.5 text-muted" aria-label="Used professionally" />
                        )}
                      </span>
                      <span className="font-mono text-[11px] text-muted">
                        {s.projectCount ? `${s.projectCount} project${s.projectCount > 1 ? "s" : ""}` : s.professional ? "at work" : "—"}
                      </span>
                    </div>
                    <div className="h-[3px] overflow-hidden rounded-full bg-fg/[.07]">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-fg/40 to-fg"
                        initial={{ width: 0 }}
                        whileInView={{ width: `${Math.max(s.projectCount / max, s.professional ? 0.35 : 0.08) * 100}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 1.2, delay: 0.1 + i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </SpotlightCard>
          </StaggerItem>
        ))}
      </Stagger>
      <p className="mt-6 flex items-center gap-2 text-xs text-muted">
        <Briefcase className="size-3.5" /> used in professional work · bars show how many portfolio projects use each skill — no self-rated percentages.
      </p>
    </>
  );
}
