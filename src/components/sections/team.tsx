import Image from "next/image";
import type { TeamMember } from "@prisma/client";
import { Stagger, StaggerItem } from "@/components/motion/primitives";
import { GithubIcon, LinkedinIcon } from "@/components/brand/social-icons";
import { SectionHeading } from "./section-heading";
import { profilePhotoSource } from "@/lib/public-media";

const initials = (n: string) =>
  n
    .split(" ")
    .map((x) => x[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export function Team({ members }: { members: TeamMember[] }) {
  return (
    <section id="team" className="section">
      <div className="container-x">
        <SectionHeading
          eyebrow="The team"
          title="A small team. Senior-level focus."
          description="Every project is handled by people who write the code — no hand-offs to strangers."
        />
        <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {members.map((m) => {
            const photo = profilePhotoSource(m.photo ?? "");
            return (
              <StaggerItem key={m.id}>
                <article className="group card overflow-hidden">
                  <div className="relative aspect-[4/5] overflow-hidden bg-bg-2">
                    {photo ? (
                      <Image
                        src={photo}
                        alt={m.name}
                        fill
                        sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                        className="object-cover object-[45%_38%] transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div aria-hidden className="bg-grid flex h-full items-center justify-center bg-accent-soft font-display text-6xl font-bold text-accent">{initials(m.name)}</div>
                    )}
                  </div>
                  <div className="p-5">
                    <h3 className="font-display text-lg font-semibold">{m.name}</h3>
                    <p className="text-sm text-muted">{m.role}</p>
                    <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-muted">{m.bio}</p>
                    {m.skills.length > 0 && (
                      <ul className="mt-4 flex flex-wrap gap-1.5">
                        {m.skills.slice(0, 6).map((s) => (
                          <li key={s} className="rounded-full bg-fg/[.05] px-2 py-0.5 font-mono text-[10px] text-muted">
                            {s}
                          </li>
                        ))}
                      </ul>
                    )}
                    {(m.linkedin || m.github) && (
                      <div className="mt-4 flex gap-2 text-accent">
                        {m.linkedin && (
                          <a href={m.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} on LinkedIn`} className="grid size-11 place-items-center rounded-full bg-accent-soft hover:ring-1 hover:ring-accent">
                            <LinkedinIcon aria-hidden className="size-4" />
                          </a>
                        )}
                        {m.github && (
                          <a href={m.github} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} on GitHub`} className="grid size-11 place-items-center rounded-full bg-accent-soft hover:ring-1 hover:ring-accent">
                            <GithubIcon aria-hidden className="size-4" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}
