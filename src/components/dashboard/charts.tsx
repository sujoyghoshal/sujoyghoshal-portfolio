"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { animate, motion, useInView } from "framer-motion";
import { Briefcase, Inbox, IndianRupee, TrendingDown, TrendingUp, Users, Wallet } from "lucide-react";
import { formatMoney, type CurrencyCode } from "@/lib/utils";

/** Fixed categorical order — colour follows the entity, never its rank. */
export const SERIES = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)", "var(--series-5)", "var(--series-6)", "var(--series-7)", "var(--series-8)"];

/* ───────────────────────── Count-up number ───────────────────────── */

function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, value, { duration: 1.2, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setShown(v) });
    return () => c.stop();
  }, [inView, value]);
  return (
    <span ref={ref} aria-label={format(value)}>
      {format(Math.round(shown))}
    </span>
  );
}

/* ───────────────────────── KPI tiles ───────────────────────── */

const ICONS = { rupee: IndianRupee, wallet: Wallet, users: Users, inbox: Inbox, work: Briefcase } as const;

export type Kpi = {
  label: string;
  value: number;
  kind: "money" | "count";
  currency?: CurrencyCode;
  icon: keyof typeof ICONS;
  /** 0–100, with what the bar measures. */
  progress: { pct: number; label: string };
  href?: string;
  /** 1–8: categorical slot used for the tile's accent. */
  tone: number;
};

export function KpiGrid({ items }: { items: Kpi[] }) {
  return (
    <div className="viz grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((k, i) => {
        const color = SERIES[(k.tone - 1) % SERIES.length];
        const Icon = ICONS[k.icon];
        const pct = Math.max(0, Math.min(100, Math.round(k.progress.pct)));
        const fmt = (n: number) => (k.kind === "money" ? formatMoney(n, k.currency ?? "INR") : n.toLocaleString("en-IN"));
        const body = (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="card relative h-full overflow-hidden p-6 transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            <div className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full opacity-15 blur-2xl" style={{ background: color }} />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-2xl font-semibold tracking-tight">
                  <CountUp value={k.value} format={fmt} />
                </p>
                <p className="mt-1 text-sm text-muted">{k.label}</p>
              </div>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ background: `color-mix(in oklab, ${color} 16%, transparent)`, color }}>
                <Icon className="size-5" aria-hidden />
              </span>
            </div>
            <div className="mt-5 flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-fg/10">
                <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ delay: 0.3 + i * 0.1, duration: 1, ease: [0.22, 1, 0.36, 1] }} />
              </div>
              <span className="font-mono text-xs text-muted">{pct}%</span>
            </div>
            <p className="mt-1.5 text-[11px] text-muted">{k.progress.label}</p>
          </motion.div>
        );
        return k.href ? (
          <Link key={k.label} href={k.href} className="block">
            {body}
          </Link>
        ) : (
          <div key={k.label}>{body}</div>
        );
      })}
    </div>
  );
}

/* ───────────────────────── Daily income (thin bars) ───────────────────────── */

export function DailyBars({ data, currency, footer }: { data: { label: string; value: number }[]; currency: CurrencyCode; footer: { label: string; value: number; up?: boolean }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="viz">
      <div ref={ref} className="relative flex h-48 items-end justify-between gap-1.5" role="img" aria-label={data.map((d) => `${d.label} ${formatMoney(d.value, currency)}`).join(", ")}>
        {data.map((d, i) => {
          const isToday = i === data.length - 1;
          return (
            <div key={d.label + i} className="relative flex h-full flex-1 cursor-pointer items-end justify-center" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <motion.div
                className="w-2.5 rounded-full"
                style={{ background: isToday ? "var(--series-3)" : "var(--series-7)", opacity: hover === null || hover === i ? 1 : 0.45 }}
                initial={{ height: 0 }}
                animate={inView ? { height: `${Math.max(3, (d.value / max) * 100)}%` } : {}}
                transition={{ duration: 0.8, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
              />
              {hover === i && (
                <div className="pointer-events-none absolute bottom-full z-10 mb-2 whitespace-nowrap rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg">
                  <p className="text-muted">{d.label}</p>
                  <p className="font-semibold">{formatMoney(d.value, currency)}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2">
        {footer.map((f) => (
          <div key={f.label}>
            <p className="text-xs text-muted">{f.label}</p>
            <p className={`mt-1 flex items-center gap-1 font-mono text-xs ${f.up === false ? "text-coral" : "text-teal"}`}>
              {f.up === false ? <TrendingDown className="size-3.5" aria-hidden /> : <TrendingUp className="size-3.5" aria-hidden />}
              {compactMoney(f.value, currency)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────── Revenue area chart ───────────────────────── */

export function RevenueAreaChart({ data, currency }: { data: { label: string; value: number }[]; currency: CurrencyCode }) {
  const id = useId().replace(/:/g, "");
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true });
  const [hover, setHover] = useState<number | null>(null);

  const W = 640;
  const H = 240;
  const P = { t: 16, r: 16, b: 28, l: 64 };
  const max = niceMax(Math.max(1, ...data.map((d) => d.value)));
  const x = (i: number) => P.l + (data.length === 1 ? 0 : (i / (data.length - 1)) * (W - P.l - P.r));
  const y = (v: number) => P.t + (1 - v / max) * (H - P.t - P.b);
  const pts = data.map((d, i) => [x(i), y(d.value)] as const);
  const line = smooth(pts);
  const area = `${line} L ${x(data.length - 1)} ${H - P.b} L ${x(0)} ${H - P.b} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const short = (n: number) => compactMoney(n, currency);

  return (
    <div className="viz relative">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible" role="img" aria-label={`Revenue by month: ${data.map((d) => `${d.label} ${formatMoney(d.value, currency)}`).join(", ")}`} onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id={`fill-${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--series-7)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--series-7)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`stroke-${id}`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="var(--series-7)" />
            <stop offset="50%" stopColor="var(--series-5)" />
            <stop offset="100%" stopColor="var(--series-2)" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeDasharray={t ? "3 4" : undefined} />
            <text x={P.l - 10} y={y(t)} textAnchor="end" dominantBaseline="middle" className="fill-muted font-mono text-[10px]">
              {short(t)}
            </text>
          </g>
        ))}
        <motion.path d={area} fill={`url(#fill-${id})`} initial={{ opacity: 0 }} animate={inView ? { opacity: 1 } : {}} transition={{ duration: 1, delay: 0.6 }} />
        <motion.path d={line} fill="none" stroke={`url(#stroke-${id})`} strokeWidth={3} strokeLinecap="round" initial={{ pathLength: 0 }} animate={inView ? { pathLength: 1 } : {}} transition={{ duration: 1.4, ease: "easeInOut" }} />
        {data.map((d, i) => (
          <g key={d.label}>
            <text x={x(i)} y={H - 8} textAnchor="middle" className="fill-muted text-[11px]">
              {d.label}
            </text>
            {hover === i && <line x1={x(i)} x2={x(i)} y1={P.t} y2={H - P.b} stroke="var(--muted)" strokeDasharray="2 3" />}
            <motion.circle
              cx={x(i)}
              cy={y(d.value)}
              r={hover === i ? 7 : 5}
              fill="var(--card)"
              stroke={SERIES[[6, 4, 1, 3, 0, 2][i % 6]]}
              strokeWidth={3}
              initial={{ scale: 0 }}
              animate={inView ? { scale: 1 } : {}}
              transition={{ delay: 0.3 + i * 0.15, type: "spring", stiffness: 260, damping: 16 }}
            />
            <rect x={x(i) - (W - P.l - P.r) / (2 * Math.max(1, data.length - 1))} y={P.t} width={(W - P.l - P.r) / Math.max(1, data.length - 1)} height={H - P.t - P.b} fill="transparent" onMouseEnter={() => setHover(i)} />
          </g>
        ))}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg" style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(data[hover].value) / H) * 100}%`, marginTop: -12 }}>
          <p className="text-muted">{data[hover].label}</p>
          <p className="font-semibold">{formatMoney(data[hover].value, currency)}</p>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Donut / pie chart ───────────────────────── */

export function DonutChart({ data, centerLabel, format, variant = "donut" }: { data: { label: string; value: number }[]; centerLabel: string; format?: "money-INR" | "count"; variant?: "donut" | "pie" }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const [hover, setHover] = useState<number | null>(null);
  const total = data.reduce((s, d) => s + d.value, 0);
  const fmt = (n: number) => (format === "money-INR" ? formatMoney(n, "INR") : n.toLocaleString("en-IN"));
  const pie = variant === "pie";
  // A pie is a circle whose stroke is as wide as its diameter: the same dash animation draws both.
  const R = pie ? 40 : 70;
  const SW = pie ? 80 : 22;
  const C = 2 * Math.PI * R;
  const live = data.filter((d) => d.value).length;
  const GAP = total && live > 1 ? (pie ? 0.6 : 3) : 0;
  let acc = 0;
  const slices = data.map((d) => {
    const len = total ? (d.value / total) * C : 0;
    const s = { start: acc, len };
    acc += len;
    return s;
  });

  return (
    <div ref={ref} className="viz flex flex-col items-center gap-5">
      <div className="relative size-48 shrink-0">
        <svg viewBox="0 0 180 180" className="size-full" role="img" aria-label={`${centerLabel}: ${data.map((d) => `${d.label} ${fmt(d.value)}`).join(", ")}`}>
          <g transform="rotate(-90 90 90)">
            {!pie && <circle cx={90} cy={90} r={R} fill="none" stroke="var(--border)" strokeWidth={SW} opacity={0.5} />}
            {pie && !total && <circle cx={90} cy={90} r={80} fill="var(--border)" opacity={0.5} />}
            {total > 0 &&
              data.map((d, i) =>
                d.value ? (
                  <motion.circle
                    key={d.label}
                    cx={90}
                    cy={90}
                    r={R}
                    fill="none"
                    stroke={SERIES[i % SERIES.length]}
                    strokeWidth={SW}
                    strokeDashoffset={-slices[i].start}
                    initial={{ strokeDasharray: `0 ${C}` }}
                    animate={inView ? { strokeDasharray: `${Math.max(0, slices[i].len - GAP)} ${C}` } : {}}
                    transition={{ duration: 0.9, delay: 0.15 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                    style={{ cursor: "pointer", transformOrigin: "90px 90px", scale: hover === i ? 1.05 : 1, transition: "scale .2s" }}
                  />
                ) : null,
              )}
          </g>
          {pie &&
            total > 0 &&
            data.map((d, i) => {
              if (!d.value || d.value / total < 0.07) return null;
              const a = ((slices[i].start + slices[i].len / 2) / C) * 2 * Math.PI - Math.PI / 2;
              return (
                <motion.text key={d.label} x={90 + 50 * Math.cos(a)} y={90 + 50 * Math.sin(a)} textAnchor="middle" dominantBaseline="middle" className="pointer-events-none fill-white text-[11px] font-semibold" initial={{ opacity: 0 }} animate={inView ? { opacity: 1 } : {}} transition={{ delay: 1 + i * 0.1 }}>
                  {Math.round((d.value / total) * 100)}%
                </motion.text>
              );
            })}
        </svg>
        {!pie && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-display text-xl font-semibold">{hover !== null ? fmt(data[hover].value) : fmt(total)}</span>
            <span className="max-w-24 text-[11px] leading-tight text-muted">{hover !== null ? data[hover].label : centerLabel}</span>
          </div>
        )}
      </div>
      <ul className="flex w-full flex-wrap justify-center gap-x-4 gap-y-2 text-sm">
        {data.map((d, i) => (
          <li key={d.label} className={`flex items-center gap-2 rounded-md px-1.5 py-0.5 transition ${hover === i ? "bg-fg/5" : ""}`} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: SERIES[i % SERIES.length] }} />
            <span className="font-mono text-xs">{fmt(d.value)}</span>
            <span className="text-xs text-muted">{d.label.toLowerCase()}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────────────────────── Vertical bar chart ───────────────────────── */

export function BarChart({ data, unit = "" }: { data: { label: string; value: number }[]; unit?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div ref={ref} className="viz flex h-52 items-end gap-3" role="img" aria-label={data.map((d) => `${d.label} ${d.value}${unit}`).join(", ")}>
      {data.map((d, i) => (
        <div key={d.label} className="relative flex h-full flex-1 flex-col items-center justify-end gap-2" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
          <span className={`font-mono text-[11px] transition ${hover === i ? "text-fg" : "text-muted"}`}>{d.value}</span>
          <motion.div
            className="w-full max-w-12 rounded-t-[4px]"
            style={{ background: `linear-gradient(to top, color-mix(in oklab, ${SERIES[i % SERIES.length]} 55%, transparent), ${SERIES[i % SERIES.length]})`, opacity: hover === null || hover === i ? 1 : 0.55 }}
            initial={{ height: 0 }}
            animate={inView ? { height: `${Math.max(2, (d.value / max) * 80)}%` } : {}}
            transition={{ duration: 0.8, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
          />
          <span className="text-xs text-muted">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/* ───────────────────────── Horizontal progress bars ───────────────────────── */

export function TopList({ data, currency }: { data: { label: string; sub?: string; value: number }[]; currency: CurrencyCode }) {
  const ref = useRef<HTMLUListElement>(null);
  const inView = useInView(ref, { once: true });
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul ref={ref} className="viz space-y-3.5">
      {data.map((d, i) => (
        <li key={d.label + i}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">
              {d.label}
              {d.sub && <span className="ml-2 text-xs text-muted">{d.sub}</span>}
            </span>
            <span className="shrink-0 font-mono text-xs">{formatMoney(d.value, currency)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-fg/5">
            <motion.div className="h-full rounded-full" style={{ background: SERIES[i % SERIES.length] }} initial={{ width: 0 }} animate={inView ? { width: `${(d.value / max) * 100}%` } : {}} transition={{ duration: 0.9, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }} />
          </div>
        </li>
      ))}
      {!data.length && <li className="py-6 text-center text-sm text-muted">No paying customers yet.</li>}
    </ul>
  );
}

/* ───────────────────────── helpers ───────────────────────── */

function niceMax(v: number) {
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

export function compactMoney(minor: number, currency: CurrencyCode) {
  const major = minor / 100;
  const sym = currency === "INR" ? "₹" : "$";
  if (major >= 1e7 && currency === "INR") return `${sym}${+(major / 1e7).toFixed(1)}Cr`;
  if (major >= 1e5 && currency === "INR") return `${sym}${+(major / 1e5).toFixed(1)}L`;
  if (major >= 1e3) return `${sym}${+(major / 1e3).toFixed(1)}k`;
  return `${sym}${Math.round(major)}`;
}

/** Monotone-ish smooth path through points (Catmull-Rom → Bézier, clamped to the plot). */
function smooth(pts: readonly (readonly [number, number])[]) {
  if (pts.length < 2) return pts.length ? `M ${pts[0][0]} ${pts[0][1]}` : "";
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const t = 0.18;
    const c1y = Math.min(Math.max(p1[1] + (p2[1] - p0[1]) * t, Math.min(p1[1], p2[1])), Math.max(p1[1], p2[1]));
    const c2y = Math.min(Math.max(p2[1] - (p3[1] - p1[1]) * t, Math.min(p1[1], p2[1])), Math.max(p1[1], p2[1]));
    d += ` C ${p1[0] + (p2[0] - p0[0]) * t} ${c1y}, ${p2[0] - (p3[0] - p1[0]) * t} ${c2y}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}
