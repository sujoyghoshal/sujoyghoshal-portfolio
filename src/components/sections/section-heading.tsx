import { Reveal, TextReveal } from "@/components/motion/primitives";
import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  className,
  align = "left",
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  className?: string;
  align?: "left" | "center";
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("mb-10 flex flex-col gap-5 md:mb-14", align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between", className)}>
      <div className={cn("max-w-3xl", align === "center" && "flex flex-col items-center")}>
        <Reveal>
          <p className="eyebrow mb-4">{eyebrow}</p>
        </Reveal>
        <TextReveal text={title} className="font-display text-4xl font-bold leading-[1.04] tracking-[-0.05em] md:text-6xl" />
        {description && (
          <Reveal delay={0.15}>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted md:text-lg">{description}</p>
          </Reveal>
        )}
      </div>
      {children && <Reveal delay={0.2}>{children}</Reveal>}
    </div>
  );
}
