import Image from "next/image";
import { Award, Briefcase, Download, GraduationCap, Trophy } from "lucide-react";
import type { Experience, Education, Certification, Achievement } from "@prisma/client";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { SectionHeading } from "./section-heading";
import { formatDate } from "@/lib/utils";

type Props = {
  intro: string;
  journey: string;
  currentRole: string;
  resumeUrl: string;
  resumeName: string;
  experience: Experience[];
  education: Education[];
  certifications: Certification[];
  achievements: Achievement[];
};

const period = (s: Date, e: Date | null) => `${formatDate(s, { day: undefined })} – ${e ? formatDate(e, { day: undefined }) : "Present"}`;

export function About(p: Props) {
  return (
    <section id="about" className="section">
      <div className="container-x">
        <SectionHeading eyebrow="About me" title="Engineer by trade. Builder by nature.">
          <a
            href={p.resumeUrl}
            download={p.resumeName}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm transition hover:border-fg/40"
          >
            <Download className="size-4" /> Download Resume
          </a>
        </SectionHeading>

        <div className="grid gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <p className="font-display text-2xl leading-snug tracking-tight md:text-[1.7rem]">{p.intro}</p>
            <div className="prose-sg mt-8">
              {p.journey.split(/\n\n+/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
            <div className="card mt-8 flex items-start gap-4 p-5">
              <span className="relative mt-1 flex size-2.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex size-2.5 rounded-full bg-emerald-400" />
              </span>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-muted">Current role</p>
                <p className="mt-1 text-sm font-medium">{p.currentRole}</p>
              </div>
            </div>
          </Reveal>

          <div className="space-y-10 lg:col-span-7">
            {/* Experience timeline */}
            <div>
              <h3 className="mb-6 flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted">
                <Briefcase className="size-4" /> Experience
              </h3>
              <ol className="relative space-y-6 border-l border-border pl-8">
                {p.experience.map((e) => (
                  <Reveal as="li" key={e.id} className="relative">
                    <span className="absolute -left-[37px] top-1.5 size-3 rounded-full border-2 border-bg bg-fg" />
                    <div className="card p-6">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {e.logoUrl && (
                            <span className="flex h-9 items-center rounded-lg bg-white px-2.5 ring-1 ring-black/5">
                              <Image src={e.logoUrl} alt={`${e.company} logo`} width={96} height={22} className="h-[18px] w-auto" />
                            </span>
                          )}
                          <h4 className="font-display text-xl font-semibold">
                            {e.role} <span className="text-muted">· {e.company}</span>
                          </h4>
                        </div>
                        <span className="font-mono text-xs text-muted">{period(e.startDate, e.endDate)}</span>
                      </div>
                      {e.summary && <p className="mt-1 text-sm text-muted">{e.summary}</p>}
                      <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted">
                        {e.highlights.map((h, i) => (
                          <li key={i} className="flex gap-3">
                            <span className="mt-2 size-1 shrink-0 rounded-full bg-fg/60" />
                            {h}
                          </li>
                        ))}
                      </ul>
                      {e.tech.length > 0 && (
                        <ul className="mt-5 flex flex-wrap gap-1.5">
                          {e.tech.map((t) => (
                            <li key={t} className="rounded-full border border-border px-2.5 py-1 font-mono text-[11px] text-muted">
                              {t}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </Reveal>
                ))}
              </ol>
            </div>

            <Stagger className="grid gap-4 sm:grid-cols-2">
              <StaggerItem className="card p-6">
                <h3 className="mb-4 flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted">
                  <GraduationCap className="size-4" /> Education
                </h3>
                {p.education.map((ed) => (
                  <div key={ed.id} className="mb-3 last:mb-0">
                    <p className="font-medium">{ed.degree}</p>
                    <p className="text-sm text-muted">
                      {ed.institution}
                      {ed.location ? ` · ${ed.location}` : ""}
                    </p>
                    <p className="mt-1 font-mono text-xs text-muted">
                      {ed.startYear} – {ed.endYear ?? "Present"}
                      {ed.grade ? ` · ${ed.grade}` : ""}
                    </p>
                  </div>
                ))}
              </StaggerItem>
              <StaggerItem className="card p-6">
                <h3 className="mb-4 flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted">
                  <Award className="size-4" /> Certifications
                </h3>
                <ul className="space-y-2 text-sm">
                  {p.certifications.map((c) => (
                    <li key={c.id} className="flex items-start gap-2">
                      <span className="mt-2 size-1 shrink-0 rounded-full bg-fg/60" />
                      {c.url ? (
                        <a href={c.url} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
                          {c.name}
                        </a>
                      ) : (
                        c.name
                      )}
                    </li>
                  ))}
                </ul>
              </StaggerItem>
              {p.achievements.length > 0 && (
                <StaggerItem className="card p-6 sm:col-span-2">
                  <h3 className="mb-4 flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted">
                    <Trophy className="size-4" /> Achievements
                  </h3>
                  <ul className="grid gap-2 text-sm sm:grid-cols-2">
                    {p.achievements.map((a) => (
                      <li key={a.id} className="flex items-start gap-2">
                        <span className="mt-2 size-1 shrink-0 rounded-full bg-fg/60" />
                        {a.title}
                      </li>
                    ))}
                  </ul>
                </StaggerItem>
              )}
            </Stagger>
          </div>
        </div>
      </div>
    </section>
  );
}
