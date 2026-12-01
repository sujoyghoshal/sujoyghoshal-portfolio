"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, LogOut, ExternalLink } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/app/actions/auth";
import { NAV_ICONS } from "./nav-icons";

export type NavItem = { href: string; label: string; icon: keyof typeof NAV_ICONS; badge?: number };
export type NavGroup = { title?: string; items: NavItem[] };

export function DashboardShell({
  groups,
  user,
  brandName,
  label,
  children,
}: {
  groups: NavGroup[];
  user: { name: string | null; email: string; image: string | null; role: string };
  brandName: string;
  label: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const root = groups[0]?.items[0]?.href ?? "/";
  const isActive = (href: string) => (href === root ? pathname === href : pathname === href || pathname.startsWith(href + "/"));

  const nav = (
    <nav aria-label={label} className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
      {groups.map((g, gi) => (
        <div key={gi}>
          {g.title && <p className="mb-2 px-3 font-mono text-[10px] uppercase tracking-widest text-muted">{g.title}</p>}
          <ul className="space-y-0.5">
            {g.items.map((it) => {
              const Icon = NAV_ICONS[it.icon];
              const active = isActive(it.href);
              return (
                <li key={it.href}>
                  <Link
                    href={it.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                      active ? "bg-fg/[.08] font-medium text-fg" : "text-muted hover:bg-fg/[.04] hover:text-fg",
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span className="flex-1">{it.label}</span>
                    {!!it.badge && <span className="rounded-full bg-fg px-1.5 py-0.5 text-[10px] font-semibold leading-none text-bg">{it.badge}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const footer = (
    <div className="border-t border-border p-3">
      <div className="flex items-center gap-3 rounded-lg px-2 py-2">
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt="" className="size-8 rounded-full object-cover" />
        ) : (
          <span className="flex size-8 items-center justify-center rounded-full bg-fg text-xs font-semibold text-bg">{(user.name ?? user.email)[0].toUpperCase()}</span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{user.name ?? "Account"}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
        </div>
        <form action={logoutAction}>
          <button type="submit" aria-label="Sign out" className="rounded-md p-1.5 text-muted hover:bg-fg/5 hover:text-fg">
            <LogOut className="size-4" />
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-bg lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-border bg-bg-2/40 lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <Link href={root}>
            <Logo name={brandName} />
          </Link>
        </div>
        <p className="px-6 pt-4 font-mono text-[10px] uppercase tracking-widest text-muted">{label}</p>
        {nav}
        {footer}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Close menu" className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="relative flex h-full w-72 flex-col border-r border-border bg-bg">
            <div className="flex h-16 items-center justify-between border-b border-border px-5">
              <Logo name={brandName} />
              <button aria-label="Close menu" onClick={() => setOpen(false)}>
                <X className="size-5" />
              </button>
            </div>
            {nav}
            {footer}
          </aside>
        </div>
      )}

      <div className="min-w-0">
        <header className="glass sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border px-4 md:px-8">
          <button aria-label="Open menu" className="lg:hidden" onClick={() => setOpen(true)}>
            <Menu className="size-5" />
          </button>
          <p className="text-sm text-muted lg:hidden">{label}</p>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/" className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-muted hover:text-fg sm:inline-flex">
              View site <ExternalLink className="size-3.5" />
            </Link>
            <ThemeToggle />
          </div>
        </header>
        <main id="main" className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
