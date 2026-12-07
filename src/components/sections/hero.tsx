import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Asterisk, Braces, Download, MapPin } from "lucide-react";
import { Magnetic } from "@/components/motion/primitives";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

type Props = {
  heading: string;
  subheading: string;
  name: string;
  title: string;
  intro: string;
  location: string;
  photo: string | null;
  resumeUrl: string | null;
  resumeName: string;
  availability: "available" | "limited" | "unavailable";
  availabilityText: string;
  tech: string[];
};

const availabilityColors = {
  available: "bg-emerald-500",
  limited: "bg-amber-500",
  unavailable: "bg-muted",
};

export function Hero(p: Props) {
  const words = p.heading.trim().split(/\s+/);
  const accentStart = Math.max(1, words.length - 2);
  const opening = words.slice(0, accentStart).join(" ");
  const ending = words.slice(accentStart).join(" ");

  return (
    <section id="home" className="portfolio-hero relative isolate overflow-hidden border-b border-border">
      <div aria-hidden className="bg-grid pointer-events-none absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_90%_0%,black,transparent_66%)]" />
      <div className="container-x grid items-center gap-12 pb-12 pt-28 sm:pt-32 lg:grid-cols-[1.25fr_1fr] lg:gap-14 lg:pb-16 lg:pt-36 xl:gap-20">
        <div className="hero-enter min-w-0">
          {p.availabilityText && (
            <p className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-fg">
              <span aria-hidden className={cn("size-2 shrink-0 rounded-full", availabilityColors[p.availability])} />
              {p.availabilityText}
            </p>
          )}
          <h1 className="portfolio-headline max-w-[11em] font-display font-bold">
            {opening}{ending && <> <span className="portfolio-ink">{ending}</span></>}
          </h1>
          <p className="mt-6 max-w-[52ch] text-base leading-relaxed text-muted sm:text-lg">{p.subheading}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Magnetic strength={0.2}>
              <Link href="/#projects" className={cn(buttonVariants({ size: "lg" }), "group gap-1.5 px-4 text-sm sm:gap-2 sm:px-7 sm:text-[0.95rem]")}>
                View projects
                <ArrowDown aria-hidden className="transition-transform group-hover:translate-y-0.5" />
              </Link>
            </Magnetic>
            <Link href="/hire" className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "group gap-1.5 px-4 text-sm sm:gap-2 sm:px-7 sm:text-[0.95rem]")}>
              Request a quote
              <ArrowUpRight aria-hidden className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>
          <p className="mt-6 max-w-[61ch] border-l-2 border-accent/35 pl-4 text-sm leading-relaxed text-muted sm:mt-8">{p.intro}</p>
        </div>

        <figure className="hero-enter portrait-stage relative mx-auto w-full max-w-[30rem] isolate rounded-[2rem] p-4 sm:p-6 lg:max-w-none">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
            <div className="portrait-orbit absolute -left-[30%] top-[3%] h-[54%] w-[165%]" />
            <div className="portrait-orbit absolute -left-[36%] top-[11%] h-[60%] w-[175%]" />
          </div>
          <div className="relative grid aspect-[1.13] place-items-center overflow-hidden rounded-[1.35rem] bg-accent-soft ring-1 ring-white/70">
            {p.photo ? (
              <Image
                src={p.photo}
                alt={p.name}
                fill
                priority
                sizes="(min-width: 1280px) 450px, (min-width: 1024px) 36vw, (min-width: 640px) 430px, 84vw"
                className="hero-portrait object-cover"
              />
            ) : (
              <div aria-hidden className="bg-grid grid h-full w-full place-items-center text-accent">
                <Braces className="size-1/2 -rotate-12" strokeWidth={1.1} />
              </div>
            )}
          </div>
          <Asterisk aria-hidden className="portrait-spark absolute right-1 top-1 size-10 rounded-full bg-site-lime p-1.5 text-[#261842] shadow-md sm:right-2 sm:top-2 sm:size-14" strokeWidth={1.8} />
          <figcaption className="mt-4 rounded-[1.25rem] bg-card p-4 sm:p-5">
            <p className="font-display text-2xl font-bold leading-tight sm:text-3xl">{p.name}</p>
            <p className="mt-1 text-sm leading-snug text-muted">{p.title}</p>
            {p.location && (
              <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-site-teal">
                <MapPin aria-hidden className="size-4 shrink-0" /> {p.location}
              </p>
            )}
          </figcaption>
        </figure>
      </div>
      <div className="container-x pb-7 lg:pb-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
          {p.tech.length > 0 && (
            <ul aria-label="Technologies" className="flex flex-wrap gap-2">
              {p.tech.slice(0, 8).map((tech) => (
                <li key={tech} className="rounded-full border border-border bg-card px-3 py-1.5 font-mono text-xs text-muted">{tech}</li>
              ))}
            </ul>
          )}
          {p.resumeUrl && (
            <a href={p.resumeUrl} download={p.resumeName} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-medium text-accent underline-offset-4 hover:underline">
              <Download aria-hidden className="size-4" /> Download résumé
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
