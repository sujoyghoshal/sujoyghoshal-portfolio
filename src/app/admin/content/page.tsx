import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/ui/misc";
import { SettingsForm } from "@/components/dashboard/settings-form";
import { EditDisclosure } from "@/components/dashboard/content-forms";
import { InlineAction } from "@/components/dashboard/action-form";
import { deleteSocial, saveSettings, saveSocial } from "@/app/actions/admin/content";

const socialFields = [
  { name: "platform", label: "Platform", hint: "linkedin, github, instagram, x, youtube, website…" },
  { name: "url", label: "URL", type: "url" as const },
  { name: "order", label: "Order", type: "number" as const },
  { name: "enabled", label: "Visible on site", type: "checkbox" as const },
];

export default async function AdminContent() {
  const [s, social] = await Promise.all([getSettings(), db.socialLink.findMany({ orderBy: { order: "asc" } })]);
  const stats: Record<string, unknown> = { note: s.stats.note };
  s.stats.items.forEach((it, i) => Object.assign(stats, { [`value_${i}`]: it.value, [`suffix_${i}`]: it.suffix, [`label_${i}`]: it.label }));

  return (
    <>
      <PageHeader title="Homepage content" description="Hero, statistics, contact details and social links." />
      <div className="space-y-6">
        <section className="card p-6">
          <h2 className="mb-4 font-medium">Hero</h2>
          <SettingsForm
            action={saveSettings.bind(null, "hero")}
            values={s.hero}
            fields={[
              { name: "heading", label: "Main heading", full: true },
              { name: "subheading", label: "Supporting text", type: "textarea", rows: 2 },
              { name: "name", label: "Name" },
              { name: "title", label: "Professional title" },
              { name: "intro", label: "Short introduction", type: "textarea", rows: 2 },
              { name: "location", label: "Location" },
            ]}
          />
        </section>

        <section className="card p-6">
          <h2 className="mb-1 font-medium">Statistics</h2>
          <p className="mb-4 text-xs text-muted">Only show numbers you can stand behind. Leave a label blank to hide that stat.</p>
          <SettingsForm
            action={saveSettings.bind(null, "stats")}
            values={stats}
            fields={[
              ...[0, 1, 2, 3, 4, 5].flatMap((i) => [
                { name: `label_${i}`, label: `Stat ${i + 1} label` },
                { name: `value_${i}`, label: "Value", type: "number" as const },
                { name: `suffix_${i}`, label: "Suffix (+, %, …)", full: true },
              ]),
              { name: "note", label: "Caption under stats", full: true },
            ]}
          />
        </section>

        <section className="card p-6">
          <h2 className="mb-4 font-medium">Contact details</h2>
          <SettingsForm
            action={saveSettings.bind(null, "contact")}
            values={s.contact}
            fields={[
              { name: "email", label: "Email", type: "email" },
              { name: "phone", label: "Phone" },
              { name: "location", label: "Location", full: true },
            ]}
          />
        </section>

        <section>
          <h2 className="mb-3 font-medium">Social links</h2>
          <div className="space-y-3">
            {social.map((l) => (
              <EditDisclosure key={l.id} summary={<span className="flex-1 text-sm"><b className="capitalize">{l.platform}</b> <span className="text-muted">{l.url}</span></span>}>
                <SettingsForm action={saveSocial.bind(null, l.id)} fields={socialFields} values={l} />
                <InlineAction action={deleteSocial.bind(null, l.id)} confirm="Delete this link?" className="mt-4 block">
                  <button className="text-xs text-red-500 hover:underline">Delete</button>
                </InlineAction>
              </EditDisclosure>
            ))}
            <EditDisclosure summary={<span className="text-sm font-medium">+ Add social link</span>}>
              <SettingsForm action={saveSocial.bind(null, null)} fields={socialFields} values={{ enabled: true, order: 9 }} reset />
            </EditDisclosure>
          </div>
        </section>
      </div>
    </>
  );
}
