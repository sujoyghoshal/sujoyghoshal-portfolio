import { Counter, Stagger, StaggerItem } from "@/components/motion/primitives";

export function Stats({ items, note }: { items: { value: number; suffix: string; label: string }[]; note?: string }) {
  if (!items.length) return null;
  return (
    <section aria-label="Highlights" className="border-y border-border bg-bg-2/40">
      <Stagger className="container-x grid grid-cols-2 divide-border md:grid-cols-4 md:divide-x">
        {items.map((s) => (
          <StaggerItem key={s.label} className="px-2 py-10 text-center md:px-6 md:py-14">
            <Counter to={s.value} suffix={s.suffix} className="block font-display text-5xl font-semibold tracking-tight md:text-6xl" />
            <p className="mt-2 text-sm text-muted">{s.label}</p>
          </StaggerItem>
        ))}
      </Stagger>
      {note && (
        <p className="border-t border-border py-3 text-center font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{note}</p>
      )}
    </section>
  );
}
