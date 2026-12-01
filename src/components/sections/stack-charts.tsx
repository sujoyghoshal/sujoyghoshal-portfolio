"use client";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Row = { label: string; value: number; detail?: string };

/**
 * Animated horizontal bar chart — single series, so no legend; the title names it.
 * Thin bars with a rounded data-end anchored to the baseline, recessive gridlines,
 * per-bar hover tooltip, value label at the bar end, and a visually-hidden table.
 * All values are live database counts (never invented).
 */
function BarChart({ title, caption, rows, unit, accent }: { title: string; caption: string; rows: Row[]; unit: [string, string]; accent?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...rows.map((r) => r.value));
  const ticks = Array.from({ length: max + 1 }, (_, i) => i).filter((t) => max <= 6 || t % Math.ceil(max / 5) === 0);

  return (
    <figure ref={ref} className="card relative p-6 md:p-8">
      <figcaption className="mb-6">
        <h3 className="font-display text-lg font-semibold">{title}</h3>
        <p className="mt-1 text-sm text-muted">{caption}</p>
      </figcaption>

      <div className="relative" onMouseLeave={() => setHover(null)}>
        {/* recessive gridlines */}
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-[38%] right-10 sm:left-[32%]">
          {ticks.map((t) => (
            <span key={t} className="absolute inset-y-0 border-l border-dashed border-border/70" style={{ left: `${(t / max) * 100}%` }}>
              <span className="absolute -bottom-6 -translate-x-1/2 font-mono text-[10px] text-muted">{t}</span>
            </span>
          ))}
        </div>

        <ul className="relative space-y-[6px]" aria-hidden>
          {rows.map((r, i) => (
            <li
              key={r.label}
              className="group relative flex h-8 items-center"
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              tabIndex={0}
              aria-label={`${r.label}: ${r.value} ${r.value === 1 ? unit[0] : unit[1]}`}
            >
              <span className={cn("w-[38%] shrink-0 truncate pr-3 text-right text-sm transition-colors sm:w-[32%]", hover === i ? "text-fg" : "text-muted")}>{r.label}</span>
              <span className="relative mr-10 h-full flex-1">
                <motion.span
                  className={cn(
                    "absolute inset-y-[7px] left-0 rounded-r-[4px] transition-opacity",
                    accent ? "bg-gradient-to-r from-fg/50 to-fg" : "bg-fg",
                    hover !== null && hover !== i ? "opacity-35" : "opacity-100",
                  )}
                  initial={{ width: reduce ? `${(r.value / max) * 100}%` : 0 }}
                  animate={inView ? { width: `${(r.value / max) * 100}%` } : undefined}
                  transition={{ duration: 1.1, delay: 0.08 * i, ease: [0.22, 1, 0.36, 1] }}
                />
                <motion.span
                  className="absolute top-1/2 -translate-y-1/2 pl-2 font-mono text-xs text-fg"
                  initial={{ left: reduce ? `${(r.value / max) * 100}%` : "0%", opacity: reduce ? 1 : 0 }}
                  animate={inView ? { left: `${(r.value / max) * 100}%`, opacity: 1 } : undefined}
                  transition={{ duration: 1.1, delay: 0.08 * i, ease: [0.22, 1, 0.36, 1] }}
                >
                  {r.value}
                </motion.span>
                {hover === i && r.detail && (
                  <span
                    role="tooltip"
                    className="glass absolute bottom-full z-10 mb-2 max-w-72 rounded-xl border border-border px-3 py-2 text-xs shadow-xl"
                    style={{ left: `min(${(r.value / max) * 100}%, 55%)` }}
                  >
                    <span className="block font-medium text-fg">
                      {r.label} · {r.value} {r.value === 1 ? unit[0] : unit[1]}
                    </span>
                    <span className="mt-0.5 block text-muted">{r.detail}</span>
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
        <div className="h-6" />
      </div>

      {/* Table view for screen readers */}
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>Item</th>
            <th>{unit[1]}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <td>{r.label}</td>
              <td>{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function StackCharts({ techUsage, skillsByArea }: { techUsage: Row[]; skillsByArea: Row[] }) {
  if (!techUsage.length && !skillsByArea.length) return null;
  return (
    <div className="mb-10 grid gap-4 lg:grid-cols-2">
      {techUsage.length > 0 && (
        <BarChart title="Technologies across my projects" caption="How many portfolio projects use each technology — hover a bar for the projects." rows={techUsage} unit={["project", "projects"]} />
      )}
      {skillsByArea.length > 0 && (
        <BarChart title="Skills by area" caption="Number of skills from my resume in each area — hover for the list." rows={skillsByArea} unit={["skill", "skills"]} accent />
      )}
    </div>
  );
}
