"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "./theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const links = [
  { href: "/#projects", label: "Work", id: "projects" },
  { href: "/#services", label: "Services", id: "services" },
  { href: "/#about", label: "About", id: "about" },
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
  const [active, setActive] = useState("home");
  const menuButton = useRef<HTMLButtonElement>(null);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => {
    setScrolled(y > 20);
    if (y < 100) setActive("home");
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
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const wideScreen = window.matchMedia("(min-width: 1024px)");
    const onResize = () => { if (wideScreen.matches) setOpen(false); };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    document.body.style.overflow = "hidden";
    wideScreen.addEventListener("change", onResize);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      wideScreen.removeEventListener("change", onResize);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const accountHref = user ? (user.role === "ADMIN" ? "/admin" : "/dashboard") : "/login";

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50">
        <div
          className={cn(
            "glass mx-auto mt-3 flex h-16 w-[calc(100%-1.5rem)] max-w-[76rem] items-center justify-between gap-3 rounded-[1.25rem] border border-border px-2.5 pl-4 transition-shadow md:mt-4 md:px-4",
            scrolled ? "shadow-lg shadow-accent/8" : "shadow-sm shadow-accent/5",
          )}
        >
          <Link href="/" aria-label={`${brandName} — home`} className="shrink-0">
            <Logo name={brandName} src={logoUrl} />
          </Link>

          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {links.map((l) => {
                const isActive = pathname === "/" ? active === l.id : l.id === "projects" && pathname.startsWith("/projects");
                return (
                  <li key={l.id}>
                    <Link
                      href={l.href}
                      aria-current={isActive ? "location" : undefined}
                      className={cn("relative isolate inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium transition-colors", isActive ? "text-accent" : "text-muted hover:text-accent")}
                    >
                      {isActive && (
                        <motion.span aria-hidden layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full bg-accent-soft" transition={{ type: "spring", stiffness: 380, damping: 30 }} />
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
            <Link href={accountHref} className="hidden min-h-11 items-center rounded-full px-3 text-sm font-medium text-muted transition hover:text-accent sm:inline-flex">
              {user ? "Dashboard" : "Sign in"}
            </Link>
            <Link href="/hire" className={cn(buttonVariants(), "group hidden min-h-11 px-4 lg:inline-flex")}>
              Let&apos;s talk
              <ArrowUpRight aria-hidden className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
            <button
              ref={menuButton}
              type="button"
              className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border text-accent hover:bg-accent-soft lg:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="portfolio-hero fixed inset-0 z-40 flex flex-col overflow-y-auto bg-bg px-6 pb-8 pt-24 lg:hidden"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.24 }}
          >
            <nav aria-label="Mobile">
              <ul className="flex flex-col gap-1">
                {[...links, { href: accountHref, label: user ? "Dashboard" : "Sign in", id: "acct" }].map((l, i) => (
                  <motion.li key={l.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.035 }}>
                    <Link href={l.href} onClick={() => setOpen(false)} className="flex items-center border-b border-border py-4 font-display text-3xl font-semibold tracking-tight hover:text-accent">
                      {l.label}
                    </Link>
                  </motion.li>
                ))}
              </ul>
            </nav>
            <Link href="/hire" onClick={() => setOpen(false)} className={cn(buttonVariants({ size: "lg" }), "mt-6 w-full")}>
              Request a quote <ArrowUpRight aria-hidden />
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
