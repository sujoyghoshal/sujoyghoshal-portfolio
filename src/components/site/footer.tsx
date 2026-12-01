import Link from "next/link";
import { ArrowUpRight, Mail } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { SocialPill } from "@/components/brand/social-pill";
import { getServices, getSocialLinks } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { Magnetic, TextReveal } from "@/components/motion/primitives";

export async function Footer() {
  const [settings, services, social] = await Promise.all([getSettings(), getServices(), getSocialLinks()]);
  const { general, contact, branding } = settings;
  const year = new Date().getFullYear();
  return (
    <footer className="relative overflow-hidden border-t border-border bg-bg">
      {/* Final CTA */}
      <section className="container-x py-24 md:py-32" aria-labelledby="final-cta">
        <p className="eyebrow mb-6">Start a project</p>
        <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <TextReveal
            as="h2"
            text="Have an idea? Let's build something extraordinary."
            className="max-w-4xl font-display text-4xl font-semibold leading-[1.02] tracking-tight sm:text-6xl md:text-7xl"
          />
          <Magnetic strength={0.4}>
            <Link
              href="/hire"
              data-cursor="Let's go"
              className="group flex size-36 shrink-0 items-center justify-center rounded-full bg-fg text-center text-sm font-medium text-bg transition-transform hover:scale-105 md:size-44"
            >
              <span className="flex flex-col items-center gap-1">
                Let&apos;s Work
                <br />
                Together
                <ArrowUpRight className="mt-1 size-5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
            </Link>
          </Magnetic>
        </div>
      </section>

      <div className="container-x grid gap-12 border-t border-border py-16 md:grid-cols-12">
        <div className="md:col-span-4">
          <Logo name={general.brandName} src={branding.logoUrl} />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">
            {general.tagline} A full-stack developer and a small, focused team building scalable web applications, APIs and digital products.
          </p>
          <a href={`mailto:${contact.email}`} className="mt-6 inline-flex items-center gap-2 text-sm text-fg underline-offset-4 hover:underline">
            <Mail className="size-4" /> {contact.email}
          </a>
          {social.length > 0 && (
            <ul className="mt-6 grid max-w-sm gap-2">
              {social.map((s) => (
                <li key={s.id}>
                  <SocialPill platform={s.platform} url={s.url} />
                </li>
              ))}
            </ul>
          )}
        </div>
        <nav aria-label="Footer" className="md:col-span-2">
          <p className="mb-4 font-mono text-xs uppercase tracking-widest text-muted">Navigate</p>
          <ul className="space-y-2.5 text-sm">
            {[
              ["About", "/#about"],
              ["Services", "/#services"],
              ["Projects", "/projects"],
              ["Team", "/#team"],
              ["Testimonials", "/#testimonials"],
              ["Hire Me", "/hire"],
              ["Client login", "/login"],
            ].map(([l, h]) => (
              <li key={h}>
                <Link href={h} className="text-muted transition hover:text-fg">
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="md:col-span-4">
          <p className="mb-4 font-mono text-xs uppercase tracking-widest text-muted">Services</p>
          <ul className="grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
            {services.map((s) => (
              <li key={s.id}>
                <Link href={`/hire?service=${s.slug}`} className="text-muted transition hover:text-fg">
                  {s.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-2">
          <p className="mb-4 font-mono text-xs uppercase tracking-widest text-muted">Legal</p>
          <ul className="space-y-2.5 text-sm">
            <li>
              <Link href="/privacy" className="text-muted transition hover:text-fg">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="text-muted transition hover:text-fg">
                Terms &amp; Conditions
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="container-x flex flex-col items-center justify-between gap-3 border-t border-border py-8 text-xs text-muted sm:flex-row">
        <p>
          © {year} {general.brandName}. All rights reserved.
        </p>
        <p className="font-mono">{contact.location}</p>
      </div>

      <div aria-hidden className="pointer-events-none select-none overflow-hidden">
        <p className="text-gradient translate-y-[18%] whitespace-nowrap text-center font-display text-[12.5vw] font-bold leading-none tracking-tighter opacity-[.07]">
          {general.brandName}
        </p>
      </div>
    </footer>
  );
}
