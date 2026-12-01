import Link from "next/link";
import type { Service } from "@prisma/client";
import { ArrowUpRight, Clock, Check } from "lucide-react";
import { SpotlightCard, Stagger, StaggerItem } from "@/components/motion/primitives";
import { SectionHeading } from "./section-heading";
import { ServiceIcon } from "./service-icon";
import { formatMoney } from "@/lib/utils";

export function Services({ services }: { services: Service[] }) {
  return (
    <section id="services" className="section bg-bg-2/30">
      <div className="container-x">
        <SectionHeading
          eyebrow="Services"
          title="What we can build for you."
          description="From a single API to a complete product — scoped clearly, priced transparently, and delivered with care."
        />
        <Stagger className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {services.map((s, i) => (
            <StaggerItem key={s.id} className="h-full">
              <SpotlightCard className="card flex h-full flex-col p-7">
                <div className="flex items-start justify-between">
                  <span className="flex size-12 items-center justify-center rounded-2xl border border-border bg-bg-2 transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110">
                    <ServiceIcon name={s.icon} className="size-5" />
                  </span>
                  <span className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                </div>
                <h3 className="mt-6 font-display text-xl font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted">{s.description}</p>

                {s.deliverables.length > 0 && (
                  <ul className="mt-5 space-y-1.5 text-sm">
                    {s.deliverables.map((d) => (
                      <li key={d} className="flex items-start gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-muted" />
                        {d}
                      </li>
                    ))}
                  </ul>
                )}

                {s.technologies.length > 0 && (
                  <ul className="mt-5 flex flex-wrap gap-1.5">
                    {s.technologies.map((t) => (
                      <li key={t} className="rounded-full bg-fg/[.05] px-2.5 py-1 font-mono text-[11px] text-muted">
                        {t}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-auto pt-7">
                  <div className="flex items-end justify-between border-t border-border pt-5">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Starting at</p>
                      <p className="mt-1 font-display text-lg font-semibold">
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
                    className="group/btn mt-5 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-border text-sm font-medium transition hover:bg-fg hover:text-bg"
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
