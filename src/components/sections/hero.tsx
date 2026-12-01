"use client";
import Image from "next/image";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { ArrowDown, ArrowUpRight, Download, MapPin } from "lucide-react";
import { Magnetic } from "@/components/motion/primitives";
import { cn } from "@/lib/utils";

type Props = {
  heading: string;
  subheading: string;
  name: string;
  title: string;
  intro: string;
  location: string;
  photo: string;
  resumeUrl: string;
  resumeName: string;
  availability: "available" | "limited" | "unavailable";
  availabilityText: string;
  tech: string[];
};

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero(p: Props) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const yImg = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const yText = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const words = p.heading.split(" ");
  const dot = { available: "bg-emerald-400 animate-pulse-dot", limited: "bg-amber-400", unavailable: "bg-zinc-500" }[p.availability];

  return (
    <section ref={ref} id="home" className="relative isolate flex min-h-[100svh] items-center overflow-hidden pt-28 pb-16">
      {/* Animated background */}
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,#000_20%,transparent_70%)]" />
        <motion.div
          className="absolute -top-40 left-1/2 h-[42rem] w-[42rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--fg)_12%,transparent),transparent_60%)] blur-2xl"
          animate={{ scale: [1, 1.08, 1], opacity: [0.8, 1, 0.8] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute bottom-0 right-[-10rem] h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,#c0c0c8_18%,transparent),transparent_65%)] blur-3xl"
          animate={{ x: [0, -40, 0], y: [0, -30, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="container-x grid items-center gap-14 lg:grid-cols-12">
        <motion.div style={{ y: yText, opacity: fade }} className="lg:col-span-7">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease }}
            className="mb-8 inline-flex items-center gap-2.5 rounded-full border border-border bg-card/60 py-1.5 pl-2.5 pr-4 text-xs text-muted backdrop-blur"
          >
            <span className={cn("size-2 rounded-full", dot)} />
            {p.availabilityText}
          </motion.div>

          <h1 className="font-display text-[2.7rem] font-semibold leading-[0.98] tracking-[-0.045em] sm:text-6xl md:text-7xl xl:text-[5.6rem]" aria-label={p.heading}>
            {words.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden pb-[0.1em] align-top" aria-hidden>
                <motion.span
                  className={cn("inline-block", i >= words.length - 2 && "silver")}
                  initial={{ y: "110%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 1, delay: 0.25 + i * 0.07, ease }}
                >
                  {w}
                  {i < words.length - 1 ? " " : ""}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.75, ease }}
            className="mt-7 max-w-xl text-base leading-relaxed text-muted md:text-lg"
          >
            {p.subheading}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.9, ease }}
            className="mt-10 flex flex-wrap items-center gap-3"
          >
            <Magnetic>
              <Link href="/#projects" className="group inline-flex h-12 items-center gap-2 rounded-full bg-fg px-6 text-sm font-medium text-bg transition hover:opacity-90">
                View My Work
                <ArrowDown className="size-4 transition-transform group-hover:translate-y-0.5" />
              </Link>
            </Magnetic>
            <Magnetic>
              <Link href="/hire" className="group inline-flex h-12 items-center gap-2 rounded-full border border-border bg-card/50 px-6 text-sm font-medium backdrop-blur transition hover:border-fg/40">
                Let&apos;s Work Together
                <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </Magnetic>
            <a
              href={p.resumeUrl}
              download={p.resumeName}
              className="inline-flex h-12 items-center gap-2 rounded-full px-4 text-sm text-muted underline-offset-4 transition hover:text-fg hover:underline"
            >
              <Download className="size-4" /> Download Resume
            </a>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.1 }}
            className="mt-10 max-w-lg border-l border-border pl-4 text-sm leading-relaxed text-muted"
          >
            {p.intro}
          </motion.p>
        </motion.div>

        {/* Portrait */}
        <motion.div
          className="relative mx-auto w-full max-w-sm lg:col-span-5 lg:max-w-none"
          initial={{ opacity: 0, scale: 0.94, filter: "blur(10px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          transition={{ duration: 1.2, delay: 0.35, ease }}
        >
          <motion.div style={{ y: yImg }} className="relative">
            <div className="noise relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-border bg-card">
              <Image
                src={p.photo}
                alt={`${p.name} — ${p.title}`}
                fill
                priority
                sizes="(min-width: 1024px) 40vw, 90vw"
                className="object-cover object-[45%_38%] grayscale-[35%] transition duration-700 hover:grayscale-0"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="font-display text-2xl font-semibold text-white">{p.name}</p>
                <p className="mt-1 text-sm text-white/70">{p.title}</p>
                <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-white/60">
                  <MapPin className="size-3.5" /> {p.location}
                </p>
              </div>
            </div>
            <motion.div
              className="glass absolute -left-4 top-10 hidden rounded-2xl border border-border px-4 py-3 text-xs shadow-2xl sm:block md:-left-10"
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            >
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Stack</p>
              <p className="mt-1 font-medium">Java · Spring Boot · React · GenAI</p>
            </motion.div>
            <motion.div
              className="glass absolute -right-3 bottom-28 hidden rounded-2xl border border-border px-4 py-3 text-xs shadow-2xl sm:block md:-right-8"
              animate={{ y: [0, 10, 0] }}
              transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            >
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Currently</p>
              <p className="mt-1.5 flex items-center gap-2 font-medium">
                Software Engineer @
                <span className="inline-flex h-6 items-center rounded-md bg-white px-1.5">
                  <Image src="/brand/companies/capgemini.png" alt="Capgemini" width={74} height={17} className="h-[14px] w-auto" />
                </span>
              </p>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>

      {/* Tech marquee */}
      <div aria-hidden className="mask-fade-x absolute inset-x-0 bottom-0 overflow-hidden border-t border-border py-4">
        <div className="flex w-max animate-marquee gap-12 whitespace-nowrap font-mono text-xs uppercase tracking-[0.25em] text-muted/70">
          {[...p.tech, ...p.tech].map((t, i) => (
            <span key={i} className="flex items-center gap-12">
              {t} <span className="opacity-40">✦</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
