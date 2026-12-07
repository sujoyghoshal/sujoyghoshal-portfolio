import type { Metadata } from "next";
import { ProjectGrid } from "@/components/sections/project-grid";
import { SectionHeading } from "@/components/sections/section-heading";
import { getCategories, getProjects } from "@/lib/content";

export const metadata: Metadata = {
  title: "Projects",
  description: "Full-stack, backend, frontend and e-commerce projects built by Sujoy Ghoshal and team.",
  alternates: { canonical: "/projects" },
};
export const revalidate = 3600;

export default async function ProjectsPage() {
  const [projects, categories] = await Promise.all([getProjects(), getCategories()]);
  return (
    <section className="section portfolio-hero pt-32 lg:pt-36">
      <div className="container-x">
        <SectionHeading eyebrow="Portfolio" title="Every project, in detail." description="Filter by type, open a project to see the stack, the problem and how it was solved." />
        <ProjectGrid projects={projects} categories={categories} />
      </div>
    </section>
  );
}
