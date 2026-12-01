import { ArrowUpRight } from "lucide-react";
import { SocialIcon } from "./social-icons";
import { cn } from "@/lib/utils";

/** Official brand colours, used only on the icon tile so the rest of the site stays monochrome. */
const BRAND: Record<string, { name: string; tile: string }> = {
  linkedin: { name: "LinkedIn", tile: "bg-[#0A66C2] text-white" },
  github: { name: "GitHub", tile: "bg-[#181717] text-white ring-1 ring-white/15" },
  instagram: { name: "Instagram", tile: "bg-[radial-gradient(circle_at_30%_107%,#fdf497_0%,#fdf497_5%,#fd5949_45%,#d6249f_60%,#285AEB_90%)] text-white" },
  x: { name: "X", tile: "bg-black text-white ring-1 ring-white/15" },
  twitter: { name: "X", tile: "bg-black text-white ring-1 ring-white/15" },
  youtube: { name: "YouTube", tile: "bg-[#FF0000] text-white" },
};

export function brandOf(platform: string) {
  const p = platform.toLowerCase();
  return BRAND[p] ?? { name: platform.charAt(0).toUpperCase() + platform.slice(1), tile: "bg-fg text-bg" };
}

export function handleOf(url: string) {
  try {
    const u = new URL(url);
    const parts = u.pathname.split("/").filter(Boolean);
    const last = parts[parts.length - 1];
    return last ? `@${last}` : u.hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Labelled, coloured social link: brand tile + name + handle. */
export function SocialPill({ platform, url, className }: { platform: string; url: string; className?: string }) {
  const b = brandOf(platform);
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer me"
      aria-label={`${b.name} — ${handleOf(url)} (opens in a new tab)`}
      className={cn("group flex items-center gap-3 rounded-2xl border border-border bg-card/60 py-2 pl-2 pr-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-fg/30", className)}
    >
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6", b.tile)}>
        <SocialIcon platform={platform} className="size-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium leading-tight">{b.name}</span>
        <span className="block truncate font-mono text-[11px] text-muted">{handleOf(url)}</span>
      </span>
      <ArrowUpRight className="size-4 shrink-0 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg" />
    </a>
  );
}

/** Compact coloured round icon. */
export function SocialDot({ platform, url }: { platform: string; url: string }) {
  const b = brandOf(platform);
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer me"
      aria-label={`${b.name} (opens in a new tab)`}
      title={`${b.name} ${handleOf(url)}`}
      className={cn("flex size-11 items-center justify-center rounded-full transition-transform duration-300 hover:-translate-y-0.5 hover:scale-110", b.tile)}
    >
      <SocialIcon platform={platform} className="size-[18px]" />
    </a>
  );
}
