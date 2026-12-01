import Link from "next/link";
import { cn } from "@/lib/utils";

export function StatCard({ label, value, hint, href, className }: { label: string; value: React.ReactNode; hint?: string; href?: string; className?: string }) {
  const inner = (
    <>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </>
  );
  return href ? (
    <Link href={href} className={cn("card block p-5 transition hover:border-fg/30", className)}>
      {inner}
    </Link>
  ) : (
    <div className={cn("card p-5", className)}>{inner}</div>
  );
}
