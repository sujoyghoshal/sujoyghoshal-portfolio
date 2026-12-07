import Link from "next/link";
import type { Service } from "@prisma/client";
import { ArrowUpRight, Clock, Check } from "lucide-react";
import { SpotlightCard, Stagger, StaggerItem } from "@/components/motion/primitives";
import { SectionHeading } from "./section-heading";
import { ServiceIcon } from "./service-icon";
import { cn, formatMoney } from "@/lib/utils";

const accents = ["tile-violet", "tile-teal", "tile-coral"];

export function Services({ services }: { services: Service[] }) {
  return (
    <section id="services" className="section border-y border-border bg-bg-2/45">
      <div className="container-x">
        <SectionHeading
          eyebrow="Services"
          title="What we can build for you."
          description="From a single API to a complete product — scoped clearly, priced transparently, and delivered with care."
        />
        <Stagger className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {services.map((s, i) => (
            <StaggerItem key={s.id} className="h-full">
              <SpotlightCard className={cn("card service-card flex h-full flex-col p-6 sm:p-7", accents[i % accents.length])} tilt={false}>
                <span className="flex size-12 items-center justify-center rounded-2xl bg-[var(--tile-soft)] text-[var(--tile-accent)] transition-transform duration-300 group-hover:-rotate-6">
                  <ServiceIcon name={s.icon} className="size-6" />
                </span>
                <h3 className="mt-5 font-display text-2xl font-bold tracking-tight">{s.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted">{s.description}</p>

                {s.deliverables.length > 0 && (
                  <ul className="mt-5 space-y-1.5 text-sm">
                    {s.deliverables.map((d) => (
                      <li key={d} className="flex items-start gap-2">
                        <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-[var(--tile-accent)]" />
                        {d}
                      </li>
                    ))}
                  </ul>
                )}

                {s.technologies.length > 0 && (
                  <ul className="mt-5 flex flex-wrap gap-1.5">
                    {s.technologies.map((t) => (
                      <li key={t} className="rounded-full border border-border bg-card px-2.5 py-1 font-mono text-xs text-muted">
                        {t}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-auto pt-7">
                  <div className="flex items-end justify-between border-t border-border pt-5">
                    <div>
                      {s.startingPrice != null && <p className="font-mono text-xs uppercase tracking-wider text-muted">Starting at</p>}
                      <p className="mt-1 font-display text-xl font-bold">
                        {s.startingPrice != null ? formatMoney(s.startingPrice, s.currency) : "Custom quote"}
                        {s.startingPrice != null && s.priceNote && <span className="text-sm font-normal text-muted"> {s.priceNote}</span>}
                      </p>
                    </div>
                    {s.timeline && (
                      <p className="flex items-center gap-1.5 text-xs text-muted">
                        <Clock className="size-3.5" /> {s.timeline}
                      </p>
                    )}
                  </div>
                  <Link
                    href={`/hire?service=${s.slug}`}
                    className="group/btn relative mt-5 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--tile-soft)] text-sm font-semibold text-[var(--tile-accent)] transition hover:ring-1 hover:ring-[var(--tile-accent)]"
                  >
                    Request a Quote
                    <ArrowUpRight className="size-4 transition-transform group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5" />
                  </Link>
                </div>
              </SpotlightCard>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
