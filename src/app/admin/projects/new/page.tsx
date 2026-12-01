import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui/misc";
import { ProjectForm } from "@/components/dashboard/project-form";
import { saveProject } from "@/app/actions/admin/content";

export default async function NewProject() {
  const categories = await db.projectCategory.findMany({ orderBy: { order: "asc" } });
  return (
    <>
      <PageHeader title="New project" />
      <ProjectForm action={saveProject.bind(null, null)} categories={categories} />
    </>
  );
}
