import { Counter, Stagger, StaggerItem } from "@/components/motion/primitives";

export function Stats({ items, note }: { items: { value: number; suffix: string; label: string }[]; note?: string }) {
  if (!items.length) return null;
  return (
    <section aria-label="Highlights" className="border-b border-border bg-card">
      <Stagger className="container-x flex flex-wrap justify-center divide-border md:divide-x">
        {items.map((s) => (
          <StaggerItem key={s.label} className="basis-1/2 px-3 py-7 text-center text-accent even:text-site-teal md:flex-1 md:basis-0 md:px-6 md:py-9">
            <Counter to={s.value} suffix={s.suffix} className="block font-display text-4xl font-bold tracking-tight sm:text-5xl" />
            <p className="mt-2 text-sm text-muted">{s.label}</p>
          </StaggerItem>
        ))}
      </Stagger>
      {note && (
        <p className="border-t border-border px-5 py-3 text-center text-sm text-muted">{note}</p>
      )}
    </section>
  );
}
