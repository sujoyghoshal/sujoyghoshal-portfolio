import Link from "next/link";
import { cn } from "@/lib/utils";

export function FilterTabs({ base, current, options, params = {} }: { base: string; current?: string; options: { value: string; label: string; count?: number }[]; params?: Record<string, string | undefined> }) {
  return (
    <div className="mb-5 flex flex-wrap gap-1.5">
      {options.map((o) => {
        const qs = new URLSearchParams(Object.entries({ ...params, status: o.value || undefined }).filter(([, v]) => v) as [string, string][]);
        const active = (current ?? "") === o.value;
        return (
          <Link
            key={o.value}
            href={`${base}${qs.size ? `?${qs}` : ""}`}
            className={cn("rounded-full border px-3 py-1.5 text-xs transition", active ? "border-transparent bg-fg text-bg" : "border-border text-muted hover:text-fg")}
          >
            {o.label}
            {o.count !== undefined && <span className="ml-1.5 opacity-60">{o.count}</span>}
          </Link>
        );
      })}
    </div>
  );
}

export function SearchBox({ defaultValue, placeholder = "Search…", hidden = {} }: { defaultValue?: string; placeholder?: string; hidden?: Record<string, string | undefined> }) {
  return (
    <form className="mb-5" role="search">
      {Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <input
        name="q"
        defaultValue={defaultValue}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-10 w-full max-w-sm rounded-full border border-border bg-bg-2/60 px-4 text-sm placeholder:text-muted/70 focus:border-fg/40 focus:outline-none"
      />
    </form>
  );
}

export function Pagination({ base, page, pages, params = {} }: { base: string; page: number; pages: number; params?: Record<string, string | undefined> }) {
  if (pages <= 1) return null;
  const href = (p: number) => `${base}?${new URLSearchParams(Object.entries({ ...params, page: String(p) }).filter(([, v]) => v) as [string, string][])}`;
  return (
    <div className="mt-5 flex items-center justify-between text-sm text-muted">
      <span>
        Page {page} of {pages}
      </span>
      <div className="flex gap-2">
        {page > 1 && (
          <Link href={href(page - 1)} className="rounded-full border border-border px-3 py-1.5 hover:text-fg">
            Previous
          </Link>
        )}
        {page < pages && (
          <Link href={href(page + 1)} className="rounded-full border border-border px-3 py-1.5 hover:text-fg">
            Next
          </Link>
        )}
      </div>
    </div>
  );
}
