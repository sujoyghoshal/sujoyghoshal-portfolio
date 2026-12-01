import { cn } from "@/lib/utils";

/**
 * Brand mark: a code chevron "<", a forward slash, and a terminal cursor block —
 * "</_" — reading as "closing tag → shipping". Pure geometry, works at 16px.
 */
export function LogoMark({ className, title = "Sujoy Ghoshal" }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("size-8", className)} role="img" aria-label={title}>
      <rect width="48" height="48" rx="12" fill="currentColor" />
      <g stroke="var(--logo-fg, var(--bg))" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M19 15.5 10.5 24 19 32.5" />
        <path d="M29.5 13.5 22.5 34.5" />
      </g>
      <rect x="31" y="30" width="7.5" height="4.5" rx="1.2" fill="var(--logo-fg, var(--bg))" />
    </svg>
  );
}

export function Logo({ className, name = "Sujoy Ghoshal", showText = true, src }: { className?: string; name?: string; showText?: boolean; src?: string | null }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-fg", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} width={32} height={32} className="size-8 shrink-0 rounded-lg object-contain" />
      ) : (
        <LogoMark className="size-8 shrink-0" title={name} />
      )}
      {showText && (
        <span className="font-display text-[1.05rem] font-semibold tracking-tight leading-none">
          {name}
          <span className="text-muted">.</span>
        </span>
      )}
    </span>
  );
}
