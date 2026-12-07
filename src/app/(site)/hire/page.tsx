import type { Metadata } from "next";
import { Clock, FileCheck2, ShieldCheck } from "lucide-react";
import { InquiryForm } from "@/components/forms/inquiry-form";
import { SectionHeading } from "@/components/sections/section-heading";
import { getServices } from "@/lib/content";
import { currentUser } from "@/lib/rbac";
import { db } from "@/lib/db";

export const metadata: Metadata = {
  title: "Hire Me — Start a Project",
  description: "Tell us about your project. Get a reply within 24–48 hours and a tracked inquiry ID.",
  alternates: { canonical: "/hire" },
};

const CATEGORY_BY_SERVICE: Record<string, string> = {
  "full-stack-web-development": "Full-Stack Web Application",
  "frontend-development": "Frontend / Website",
  "backend-development": "Backend / REST API",
  "rest-api-development": "Backend / REST API",
  "ecommerce-website-development": "E-commerce",
  "custom-software-development": "Custom Software",
  "database-design": "Database Design",
  "website-optimization": "Optimization",
  "maintenance-support": "Maintenance & Support",
};

export default async function HirePage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const { service } = await searchParams;
  const [services, user] = await Promise.all([getServices(), currentUser()]);
  const selected = services.find((s) => s.slug === service);
  const profile = user ? await db.profile.findUnique({ where: { userId: user.id } }) : null;

  return (
    <section className="section portfolio-hero pt-32 lg:pt-36">
      <div className="container-x grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SectionHeading
            eyebrow="Hire me"
            title="Let's build something great."
            description={selected ? `You're requesting a quote for ${selected.title}.` : "Share a few details and we'll come back with questions, a plan and a quotation."}
            className="mb-10 md:mb-10"
          />
          <ul className="space-y-5 text-sm">
            {[
              { icon: Clock, t: "Reply within 24–48 hours", d: "Every request is read by a developer, not a bot." },
              { icon: FileCheck2, t: "Clear quotation", d: "Fixed scope, milestones and a transparent payment schedule." },
              { icon: ShieldCheck, t: "Secure payments", d: "Razorpay (India) and Stripe (international). We never see your card." },
            ].map((x) => (
              <li key={x.t} className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <x.icon aria-hidden className="size-5" />
                </span>
                <div>
                  <p className="font-medium">{x.t}</p>
                  <p className="mt-0.5 text-muted">{x.d}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-8">
          <InquiryForm
            services={services.map((s) => ({ id: s.id, title: s.title }))}
            signedIn={Boolean(user)}
            defaults={{
              serviceId: selected?.id,
              category: service ? CATEGORY_BY_SERVICE[service] : undefined,
              fullName: user?.name ?? undefined,
              email: user?.email,
              phone: profile?.phone ?? undefined,
              company: profile?.company ?? undefined,
            }}
          />
        </div>
      </div>
    </section>
  );
}
