import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui/misc";
import { SKILL_CATEGORIES, SkillForm } from "@/components/dashboard/content-forms";
import { InlineAction } from "@/components/dashboard/action-form";
import { deleteSkill, saveSkill } from "@/app/actions/admin/content";

export default async function AdminSkills() {
  const skills = await db.skill.findMany({ orderBy: [{ category: "asc" }, { order: "asc" }] });
  return (
    <>
      <PageHeader title="Skills" description="The site shows how many projects use each skill (matched by technology name) — no self-rated percentages." />
      <section className="card mb-6 p-5">
        <h2 className="mb-3 font-medium">Add skill</h2>
        <SkillForm action={saveSkill.bind(null, null)} />
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        {SKILL_CATEGORIES.map(([cat, label]) => (
          <section key={cat} className="card p-5">
            <h2 className="mb-4 font-medium">{label}</h2>
            <ul className="space-y-3">
              {skills
                .filter((s) => s.category === cat)
                .map((s) => (
                  <li key={s.id} className="border-b border-border pb-3 last:border-0">
                    <SkillForm action={saveSkill.bind(null, s.id)} s={s} />
                    <InlineAction action={deleteSkill.bind(null, s.id)} confirm={`Delete ${s.name}?`}>
                      <button className="mt-1 text-xs text-muted hover:text-red-500">Delete</button>
                    </InlineAction>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
