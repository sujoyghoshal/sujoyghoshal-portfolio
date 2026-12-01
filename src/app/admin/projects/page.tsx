import Link from "next/link";
import Image from "next/image";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { ActionForm, InlineAction } from "@/components/dashboard/action-form";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { deleteCategory, saveCategory } from "@/app/actions/admin/content";

export default async function AdminProjects() {
  const [projects, categories] = await Promise.all([
    db.project.findMany({ orderBy: [{ order: "asc" }, { createdAt: "desc" }], include: { category: true } }),
    db.projectCategory.findMany({ orderBy: { order: "asc" }, include: { _count: { select: { projects: true } } } }),
  ]);
  return (
    <>
      <PageHeader title="Portfolio projects" description="Projects shown on your website. Only add real work.">
        <Link href="/admin/projects/new" className="inline-flex h-10 items-center rounded-full bg-fg px-5 text-sm font-medium text-bg">
          New project
        </Link>
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-4">
        <div className="card overflow-x-auto lg:col-span-3">
          <table className="table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Category</th>
                <th>Links</th>
                <th>Order</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/admin/projects/${p.id}`} className="flex items-center gap-3">
                      <span className="relative block h-10 w-16 shrink-0 overflow-hidden rounded-md border border-border bg-bg-2">
                        {p.coverImage && <Image src={p.coverImage} alt="" fill sizes="64px" className="object-cover" />}
                      </span>
                      <span>
                        <span className="font-medium hover:underline">{p.title}</span>
                        <span className="block text-xs text-muted">/projects/{p.slug}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="text-muted">{p.category.name}</td>
                  <td className="text-xs text-muted">{[p.liveUrl && "Live", p.githubUrl && "GitHub"].filter(Boolean).join(" · ") || "—"}</td>
                  <td>{p.order}</td>
                  <td className="space-x-1">
                    {p.published ? <Badge tone="green">Published</Badge> : <Badge>Hidden</Badge>}
                    {p.featured && <Badge tone="solid">Featured</Badge>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <section className="card h-fit p-5">
          <h2 className="mb-3 font-medium">Categories</h2>
          <ul className="mb-4 space-y-1.5 text-sm">
            {categories.map((c) => (
              <li key={c.id} className="flex items-center justify-between">
                <span>
                  {c.name} <span className="text-xs text-muted">({c._count.projects})</span>
                </span>
                {c._count.projects === 0 && (
                  <InlineAction action={deleteCategory.bind(null, c.id)} confirm={`Delete category “${c.name}”?`}>
                    <button className="text-xs text-muted hover:text-red-500">Delete</button>
                  </InlineAction>
                )}
              </li>
            ))}
          </ul>
          <ActionForm action={saveCategory} resetOnSuccess className="space-y-2">
            <Input name="name" placeholder="New category" aria-label="New category name" required />
            <SubmitButton size="sm" variant="outline">
              Add
            </SubmitButton>
          </ActionForm>
        </section>
      </div>
    </>
  );
}
