import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui/misc";
import { ProjectForm } from "@/components/dashboard/project-form";
import { InlineAction } from "@/components/dashboard/action-form";
import { SubmitButton } from "@/components/ui/submit-button";
import { deleteProject, saveProject } from "@/app/actions/admin/content";

export default async function EditProject({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [project, categories] = await Promise.all([db.project.findUnique({ where: { id } }), db.projectCategory.findMany({ orderBy: { order: "asc" } })]);
  if (!project) notFound();
  return (
    <>
      <Link href="/admin/projects" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="size-4" /> Projects
      </Link>
      <PageHeader title={project.title}>
        <Link href={`/projects/${project.slug}`} target="_blank" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-sm">
          View <ExternalLink className="size-3.5" />
        </Link>
        <InlineAction action={deleteProject.bind(null, project.id)} confirm="Delete this project permanently?">
          <SubmitButton size="sm" variant="ghost" className="text-red-500">
            Delete
          </SubmitButton>
        </InlineAction>
      </PageHeader>
      <ProjectForm action={saveProject.bind(null, project.id)} categories={categories} project={project} />
    </>
  );
}
