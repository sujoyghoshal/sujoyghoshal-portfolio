import Link from "next/link";
import { Mail } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { SocialPill } from "@/components/brand/social-pill";
import { getServices, getSocialLinks } from "@/lib/content";
import { getSettings } from "@/lib/settings";

export async function Footer() {
  const [settings, services, social] = await Promise.all([getSettings(), getServices(), getSocialLinks()]);
  const { general, contact, branding } = settings;
  const year = new Date().getFullYear();
  return (
    <footer className="portfolio-hero relative overflow-hidden border-t border-border bg-bg">
      <div className="container-x grid gap-10 py-14 md:grid-cols-12">
        <div className="md:col-span-4">
          <Logo name={general.brandName} src={branding.logoUrl} />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">
            {general.tagline}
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
                <Link href={h} className="text-muted transition hover:text-accent">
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

    </footer>
  );
}
