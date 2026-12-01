import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/ui/misc";
import { SettingsForm } from "@/components/dashboard/settings-form";
import { EditDisclosure } from "@/components/dashboard/content-forms";
import { InlineAction } from "@/components/dashboard/action-form";
import { deleteResumeEntry, saveAchievement, saveCertification, saveEducation, saveExperience, saveSettings } from "@/app/actions/admin/content";

const ym = (d: Date | null) => (d ? d.toISOString().slice(0, 7) : "");

const expFields = [
  { name: "role", label: "Role", required: true },
  { name: "company", label: "Company", required: true },
  { name: "logoUrl", label: "Company logo URL", hint: "e.g. /brand/companies/capgemini.png or an uploaded image URL" },
  { name: "location", label: "Location" },
  { name: "summary", label: "Summary line", hint: "e.g. clients, domain, methodology" },
  { name: "startDate", label: "Start", type: "month" as const, required: true },
  { name: "endDate", label: "End", type: "month" as const, hint: "Blank = present" },
  { name: "highlights", label: "Highlights (one per line)", type: "textarea" as const, rows: 6 },
  { name: "tech", label: "Technologies (comma separated)", full: true },
  { name: "order", label: "Order", type: "number" as const },
];
const eduFields = [
  { name: "degree", label: "Degree", required: true },
  { name: "institution", label: "Institution", required: true },
  { name: "location", label: "Location" },
  { name: "grade", label: "Grade / CGPA" },
  { name: "startYear", label: "Start year", type: "number" as const, required: true },
  { name: "endYear", label: "End year", type: "number" as const },
  { name: "order", label: "Order", type: "number" as const },
];
const certFields = [
  { name: "name", label: "Certification", required: true },
  { name: "issuer", label: "Issuer" },
  { name: "url", label: "Credential URL", type: "url" as const },
  { name: "order", label: "Order", type: "number" as const },
];

export default async function AdminResume() {
  const [{ about }, experience, education, certifications, achievements] = await Promise.all([
    getSettings(),
    db.experience.findMany({ orderBy: [{ order: "asc" }, { startDate: "desc" }] }),
    db.education.findMany({ orderBy: { order: "asc" } }),
    db.certification.findMany({ orderBy: { order: "asc" } }),
    db.achievement.findMany({ orderBy: { order: "asc" } }),
  ]);
  return (
    <>
      <PageHeader title="Resume & about" description="Keep this in sync with your actual resume — it powers the About section." />
      <section className="card mb-8 p-6">
        <h2 className="mb-4 font-medium">About section</h2>
        <SettingsForm
          action={saveSettings.bind(null, "about")}
          values={about}
          fields={[
            { name: "intro", label: "Professional introduction", type: "textarea", rows: 3 },
            { name: "journey", label: "Career journey (blank line = new paragraph)", type: "textarea", rows: 6 },
            { name: "currentRole", label: "Current role", full: true },
          ]}
        />
      </section>

      <h2 className="mb-3 font-display text-xl font-semibold">Experience</h2>
      <div className="mb-8 space-y-3">
        {experience.map((x) => (
          <EditDisclosure key={x.id} summary={<span className="flex-1 font-medium">{x.role} · {x.company}</span>}>
            <SettingsForm action={saveExperience.bind(null, x.id)} fields={expFields} values={{ ...x, logoUrl: x.logoUrl ?? "", startDate: ym(x.startDate), endDate: ym(x.endDate), highlights: x.highlights.join("\n"), tech: x.tech.join(", ") }} />
            <InlineAction action={deleteResumeEntry.bind(null, "experience", x.id)} confirm="Delete this experience?" className="mt-4 block">
              <button className="text-xs text-red-500 hover:underline">Delete</button>
            </InlineAction>
          </EditDisclosure>
        ))}
        <EditDisclosure summary={<span className="font-medium">+ Add experience</span>}>
          <SettingsForm action={saveExperience.bind(null, null)} fields={expFields} values={{ order: 0 }} reset />
        </EditDisclosure>
      </div>

      <h2 className="mb-3 font-display text-xl font-semibold">Education</h2>
      <div className="mb-8 space-y-3">
        {education.map((x) => (
          <EditDisclosure key={x.id} summary={<span className="flex-1 font-medium">{x.degree} · {x.institution}</span>}>
            <SettingsForm action={saveEducation.bind(null, x.id)} fields={eduFields} values={x} />
            <InlineAction action={deleteResumeEntry.bind(null, "education", x.id)} confirm="Delete?" className="mt-4 block">
              <button className="text-xs text-red-500 hover:underline">Delete</button>
            </InlineAction>
          </EditDisclosure>
        ))}
        <EditDisclosure summary={<span className="font-medium">+ Add education</span>}>
          <SettingsForm action={saveEducation.bind(null, null)} fields={eduFields} values={{ order: 0 }} reset />
        </EditDisclosure>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 font-display text-xl font-semibold">Certifications</h2>
          <div className="space-y-3">
            {certifications.map((x) => (
              <EditDisclosure key={x.id} summary={<span className="flex-1 text-sm font-medium">{x.name}</span>}>
                <SettingsForm action={saveCertification.bind(null, x.id)} fields={certFields} values={x} />
                <InlineAction action={deleteResumeEntry.bind(null, "certification", x.id)} confirm="Delete?" className="mt-4 block">
                  <button className="text-xs text-red-500 hover:underline">Delete</button>
                </InlineAction>
              </EditDisclosure>
            ))}
            <EditDisclosure summary={<span className="text-sm font-medium">+ Add certification</span>}>
              <SettingsForm action={saveCertification.bind(null, null)} fields={certFields} values={{ order: 99 }} reset />
            </EditDisclosure>
          </div>
        </div>
        <div>
          <h2 className="mb-3 font-display text-xl font-semibold">Achievements</h2>
          <div className="space-y-3">
            {achievements.map((x) => (
              <EditDisclosure key={x.id} summary={<span className="flex-1 text-sm font-medium">{x.title}</span>}>
                <SettingsForm action={saveAchievement.bind(null, x.id)} fields={[{ name: "name", label: "Achievement", full: true }, { name: "order", label: "Order", type: "number" }]} values={{ name: x.title, order: x.order }} />
                <InlineAction action={deleteResumeEntry.bind(null, "achievement", x.id)} confirm="Delete?" className="mt-4 block">
                  <button className="text-xs text-red-500 hover:underline">Delete</button>
                </InlineAction>
              </EditDisclosure>
            ))}
            <EditDisclosure summary={<span className="text-sm font-medium">+ Add achievement</span>}>
              <SettingsForm action={saveAchievement.bind(null, null)} fields={[{ name: "name", label: "Achievement", full: true }, { name: "order", label: "Order", type: "number" }]} values={{ order: 99 }} reset />
            </EditDisclosure>
          </div>
        </div>
      </div>
    </>
  );
}
