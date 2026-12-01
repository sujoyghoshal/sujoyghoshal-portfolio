export function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: { h: string; p: string[] }[] }) {
  return (
    <article className="section pt-36">
      <div className="container-x max-w-3xl">
        <p className="eyebrow mb-5">Legal</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight md:text-6xl">{title}</h1>
        <p className="mt-4 font-mono text-xs text-muted">Last updated {updated}</p>
        <div className="mt-12 space-y-10">
          {sections.map((s) => (
            <section key={s.h}>
              <h2 className="mb-3 font-display text-xl font-semibold">{s.h}</h2>
              <div className="prose-sg">
                {s.p.map((x, i) => (
                  <p key={i}>{x}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
