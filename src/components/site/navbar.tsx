"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "./theme-toggle";
import { Magnetic } from "@/components/motion/primitives";
import { cn } from "@/lib/utils";

const links = [
  { href: "/#home", label: "Home", id: "home" },
  { href: "/#about", label: "About", id: "about" },
  { href: "/#services", label: "Services", id: "services" },
  { href: "/#projects", label: "Projects", id: "projects" },
  { href: "/#team", label: "Team", id: "team" },
  { href: "/#testimonials", label: "Testimonials", id: "testimonials" },
  { href: "/#contact", label: "Contact", id: "contact" },
];

export function Navbar({ brandName, logoUrl }: { brandName: string; logoUrl?: string | null }) {
  const pathname = usePathname();
  // Session is read client-side so public pages stay statically cacheable.
  const [user, setUser] = useState<{ name: string | null; role: string } | null>(null);
  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => setUser(s?.user ? { name: s.user.name ?? null, role: s.user.role } : null))
      .catch(() => {});
  }, []);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [active, setActive] = useState("home");
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 20);
    setHidden(y > 400 && y > prev && !open);
  });

  // Scroll-spy for the homepage sections.
  useEffect(() => {
    if (pathname !== "/") return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    links.forEach((l) => {
      const el = document.getElementById(l.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [pathname]);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const accountHref = user ? (user.role === "ADMIN" ? "/admin" : "/dashboard") : "/login";

  return (
    <>
      <motion.header
        className="fixed inset-x-0 top-0 z-50"
        animate={{ y: hidden ? "-100%" : 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      >
        <div
          className={cn(
            "mx-auto mt-3 flex h-14 max-w-7xl items-center justify-between rounded-full px-3 pl-4 transition-all duration-500 md:mt-4 md:px-4",
            "w-[calc(100%-1.5rem)]",
            scrolled ? "glass border border-border shadow-[0_8px_40px_-12px_rgba(0,0,0,.5)]" : "border border-transparent",
          )}
        >
          <Link href="/" aria-label={`${brandName} — home`} className="shrink-0">
            <Logo name={brandName} src={logoUrl} />
          </Link>

          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {links.map((l) => {
                const isActive = pathname === "/" && active === l.id;
                return (
                  <li key={l.id}>
                    <Link
                      href={l.href}
                      className={cn("relative rounded-full px-3.5 py-2 text-sm transition-colors", isActive ? "text-fg" : "text-muted hover:text-fg")}
                    >
                      {isActive && (
                        <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full bg-fg/[.07]" transition={{ type: "spring", stiffness: 380, damping: 30 }} />
                      )}
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href={accountHref} className="hidden rounded-full px-3 py-2 text-sm text-muted transition hover:text-fg sm:inline-flex">
              {user ? "Dashboard" : "Sign in"}
            </Link>
            <Magnetic className="hidden sm:inline-block">
              <Link
                href="/hire"
                className="group inline-flex h-9 items-center gap-1.5 rounded-full bg-fg px-4 text-sm font-medium text-bg transition hover:opacity-90"
              >
                Hire Me
                <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </Magnetic>
            <button
              type="button"
              className="inline-flex size-9 items-center justify-center rounded-full border border-border lg:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="fixed inset-0 z-40 flex flex-col bg-bg px-6 pb-10 pt-28 lg:hidden"
            initial={{ clipPath: "circle(0% at calc(100% - 2.5rem) 2.5rem)" }}
            animate={{ clipPath: "circle(150% at calc(100% - 2.5rem) 2.5rem)" }}
            exit={{ clipPath: "circle(0% at calc(100% - 2.5rem) 2.5rem)" }}
            transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
          >
            <nav aria-label="Mobile">
              <ul className="flex flex-col gap-1">
                {[...links, { href: accountHref, label: user ? "Dashboard" : "Sign in", id: "acct" }].map((l, i) => (
                  <motion.li key={l.id} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.05 }}>
                    <Link href={l.href} onClick={() => setOpen(false)} className="flex items-baseline gap-4 py-2 font-display text-4xl font-semibold tracking-tight">
                      <span className="font-mono text-xs text-muted">0{i + 1}</span>
                      {l.label}
                    </Link>
                  </motion.li>
                ))}
              </ul>
            </nav>
            <Link href="/hire" onClick={() => setOpen(false)} className="mt-auto inline-flex h-12 items-center justify-center gap-2 rounded-full bg-fg font-medium text-bg">
              Hire Me <ArrowUpRight className="size-4" />
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
