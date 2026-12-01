import { cn } from "@/lib/utils";

const tones = {
  default: "border-border bg-fg/[.04] text-muted",
  solid: "border-transparent bg-fg text-bg",
  green: "border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  amber: "border-amber-500/25 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  red: "border-red-500/25 bg-red-500/10 text-red-600 dark:text-red-400",
  blue: "border-sky-500/25 bg-sky-500/10 text-sky-600 dark:text-sky-400",
  violet: "border-violet-500/25 bg-violet-500/10 text-violet-600 dark:text-violet-400",
};
export type Tone = keyof typeof tones;

export function Badge({ children, tone = "default", className }: { children: React.ReactNode; tone?: Tone; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", tones[tone], className)}>
      {children}
    </span>
  );
}

const statusTones: Record<string, Tone> = {
  NEW: "blue",
  REVIEWED: "default",
  DISCUSSION: "violet",
  PROPOSAL_SENT: "amber",
  ACCEPTED: "green",
  IN_PROGRESS: "blue",
  COMPLETED: "green",
  REJECTED: "red",
  PENDING: "amber",
  PROCESSING: "blue",
  PAID: "green",
  FAILED: "red",
  REFUNDED: "default",
  DRAFT: "default",
  SENT: "amber",
  DECLINED: "red",
  EXPIRED: "default",
  NOT_STARTED: "default",
  ON_HOLD: "amber",
  CANCELLED: "red",
};

export function StatusBadge({ status }: { status: string }) {
  const label = status.toLowerCase().replace(/_/g, " ");
  return (
    <Badge tone={statusTones[status] ?? "default"} className="capitalize">
      <span className="size-1.5 rounded-full bg-current" />
      {label}
    </Badge>
  );
}
