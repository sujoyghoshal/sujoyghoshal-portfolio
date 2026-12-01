import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { Reveal } from "@/components/motion/primitives";
import { SocialDot } from "@/components/brand/social-pill";
import { SectionHeading } from "./section-heading";

export function Contact({
  email,
  phone,
  location,
  social,
}: {
  email: string;
  phone: string;
  location: string;
  social: { id: string; platform: string; url: string }[];
}) {
  const items = [
    { icon: Mail, label: "Email", value: email, href: `mailto:${email}` },
    { icon: Phone, label: "Phone / WhatsApp", value: phone, href: `tel:${phone.replace(/\s/g, "")}` },
    { icon: MapPin, label: "Based in", value: location },
  ];
  return (
    <section id="contact" className="section bg-bg-2/30">
      <div className="container-x">
        <SectionHeading eyebrow="Contact" title="Let's talk about your project." description="Tell us what you're building. You'll get a reply within 24–48 hours — and an inquiry ID to track everything." />
        <div className="grid gap-5 lg:grid-cols-3">
          {items.map((it, i) => (
            <Reveal key={it.label} delay={i * 0.08}>
              {it.href ? (
                <a href={it.href} className="card group flex h-full items-start gap-4 p-6 transition hover:border-fg/30">
                  <it.icon className="mt-0.5 size-5 text-muted" />
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-widest text-muted">{it.label}</p>
                    <p className="mt-1.5 break-all font-medium">{it.value}</p>
                  </div>
                </a>
              ) : (
                <div className="card flex h-full items-start gap-4 p-6">
                  <it.icon className="mt-0.5 size-5 text-muted" />
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-widest text-muted">{it.label}</p>
                    <p className="mt-1.5 font-medium">{it.value}</p>
                  </div>
                </div>
              )}
            </Reveal>
          ))}
        </div>
        <Reveal delay={0.2}>
          <div className="card mt-5 flex flex-col items-start justify-between gap-6 p-8 md:flex-row md:items-center md:p-10">
            <div>
              <p className="font-display text-2xl font-semibold tracking-tight">Ready to start?</p>
              <p className="mt-1 text-sm text-muted">Share your scope, budget and timeline — attach files if you have them.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {social.map((s) => (
                <SocialDot key={s.id} platform={s.platform} url={s.url} />
              ))}
              <Link href="/hire" className="group inline-flex h-11 items-center gap-2 rounded-full bg-fg px-6 text-sm font-medium text-bg">
                Start a project request <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
