"use client";
import { ActionForm, type ActionState } from "./action-form";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { SERVICE_ICONS } from "@/components/sections/service-icon";

type A = (s: ActionState, fd: FormData) => Promise<ActionState>;

export function EditDisclosure({ summary, children, open }: { summary: React.ReactNode; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="card group" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 [&::-webkit-details-marker]:hidden">
        {summary}
        <span className="text-xs text-muted group-open:hidden">Edit</span>
        <span className="hidden text-xs text-muted group-open:inline">Close</span>
      </summary>
      <div className="border-t border-border p-5">{children}</div>
    </details>
  );
}

export function ServiceForm({ action, s }: { action: A; s?: { title: string; description: string; technologies: string[]; deliverables: string[]; timeline: string | null; startingPrice: number | null; currency: string; priceNote: string | null; icon: string; published: boolean; order: number } }) {
  return (
    <ActionForm action={action} resetOnSuccess={!s} className="grid gap-4 space-y-0 sm:grid-cols-2">
      {(e) => (
        <>
          <Field label="Title" name="title" error={e.title}>
            <Input name="title" defaultValue={s?.title} required />
          </Field>
          <Field label="Icon" name="icon">
            <Select name="icon" defaultValue={s?.icon ?? "code"}>
              {Object.keys(SERVICE_ICONS).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </Select>
          </Field>
          <Field label="Description" name="description" error={e.description} className="sm:col-span-2">
            <Textarea name="description" defaultValue={s?.description} rows={3} required />
          </Field>
          <Field label="Technologies (comma separated)" name="technologies">
            <Input name="technologies" defaultValue={s?.technologies.join(", ")} />
          </Field>
          <Field label="Deliverables (comma separated)" name="deliverables">
            <Input name="deliverables" defaultValue={s?.deliverables.join(", ")} />
          </Field>
          <Field label="Estimated timeline" name="timeline">
            <Input name="timeline" defaultValue={s?.timeline ?? ""} placeholder="e.g. 2 – 4 weeks" />
          </Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Starting price" name="startingPrice" error={e.startingPrice} className="col-span-2" hint="Blank = custom quote">
              <Input name="startingPrice" type="number" min={0} step="0.01" defaultValue={s?.startingPrice != null ? s.startingPrice / 100 : ""} />
            </Field>
            <Field label="Currency" name="currency">
              <Select name="currency" defaultValue={s?.currency ?? "INR"}>
                <option>INR</option>
                <option>USD</option>
              </Select>
            </Field>
          </div>
          <Field label="Price note" name="priceNote" hint='e.g. "per hour"'>
            <Input name="priceNote" defaultValue={s?.priceNote ?? ""} />
          </Field>
          <Field label="Order" name="order">
            <Input name="order" type="number" min={0} defaultValue={s?.order ?? 99} />
          </Field>
          <div className="flex items-center justify-between sm:col-span-2">
            <Checkbox name="published" label="Published" defaultChecked={s?.published ?? true} />
            <SubmitButton pendingText="Saving…">{s ? "Save" : "Add service"}</SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}

export function TeamForm({ action, m }: { action: A; m?: { name: string; role: string; bio: string; skills: string[]; linkedin: string | null; github: string | null; published: boolean; order: number; photo: string | null } }) {
  return (
    <ActionForm action={action} resetOnSuccess={!m} className="grid gap-4 space-y-0 sm:grid-cols-2">
      {(e) => (
        <>
          <Field label="Name" name="name" error={e.name}>
            <Input name="name" defaultValue={m?.name} required />
          </Field>
          <Field label="Role" name="role" error={e.role}>
            <Input name="role" defaultValue={m?.role} required />
          </Field>
          <Field label="Short biography" name="bio" error={e.bio} className="sm:col-span-2">
            <Textarea name="bio" defaultValue={m?.bio} rows={3} required />
          </Field>
          <Field label="Skills (comma separated)" name="skills" className="sm:col-span-2">
            <Input name="skills" defaultValue={m?.skills.join(", ")} />
          </Field>
          <Field label="LinkedIn URL" name="linkedin" error={e.linkedin}>
            <Input name="linkedin" type="url" defaultValue={m?.linkedin ?? ""} />
          </Field>
          <Field label="GitHub URL" name="github" error={e.github}>
            <Input name="github" type="url" defaultValue={m?.github ?? ""} />
          </Field>
          <Field label="Profile photo" name="photo" hint="JPG, PNG or WebP · max 5 MB">
            <Input name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
          </Field>
          <Field label="Order" name="order">
            <Input name="order" type="number" min={0} defaultValue={m?.order ?? 99} />
          </Field>
          <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
            <div className="flex gap-4">
              <Checkbox name="published" label="Published" defaultChecked={m?.published ?? true} />
              {m?.photo && <Checkbox name="removePhoto" label="Remove photo" />}
            </div>
            <SubmitButton pendingText="Saving…">{m ? "Save" : "Add member"}</SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}

export function TestimonialForm({ action, t }: { action: A; t?: { clientName: string; company: string | null; projectName: string | null; feedback: string; rating: number; published: boolean; order: number } }) {
  return (
    <ActionForm action={action} resetOnSuccess={!t} className="grid gap-4 space-y-0 sm:grid-cols-2">
      {(e) => (
        <>
          <Field label="Client name" name="clientName" error={e.clientName}>
            <Input name="clientName" defaultValue={t?.clientName} required />
          </Field>
          <Field label="Company" name="company">
            <Input name="company" defaultValue={t?.company ?? ""} />
          </Field>
          <Field label="Project" name="projectName">
            <Input name="projectName" defaultValue={t?.projectName ?? ""} />
          </Field>
          <Field label="Rating" name="rating">
            <Select name="rating" defaultValue={String(t?.rating ?? 5)}>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </Select>
          </Field>
          <Field label="Feedback" name="feedback" error={e.feedback} className="sm:col-span-2">
            <Textarea name="feedback" defaultValue={t?.feedback} rows={4} required />
          </Field>
          <Field label="Client photo" name="photo">
            <Input name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
          </Field>
          <Field label="Order" name="order">
            <Input name="order" type="number" min={0} defaultValue={t?.order ?? 0} />
          </Field>
          <div className="flex items-center justify-between sm:col-span-2">
            <Checkbox name="published" label="Published (only real, client-approved feedback)" defaultChecked={t?.published ?? false} />
            <SubmitButton pendingText="Saving…">{t ? "Save" : "Add testimonial"}</SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}

export const SKILL_CATEGORIES = [
  ["FRONTEND", "Frontend Development"],
  ["BACKEND", "Backend Development"],
  ["LANGUAGES", "Programming Languages"],
  ["DATABASE", "Database"],
  ["CLOUD_DEVOPS", "Cloud & DevOps"],
  ["TOOLS", "Tools & Technologies"],
  ["AI", "AI & GenAI"],
] as const;

export function SkillForm({ action, s }: { action: A; s?: { name: string; category: string; professional: boolean; order: number } }) {
  return (
    <ActionForm action={action} resetOnSuccess={!s} className="flex flex-wrap items-end gap-3 space-y-0">
      {(e) => (
        <>
          <Field label="Skill" name="name" error={e.name} className="min-w-40 flex-1">
            <Input name="name" defaultValue={s?.name} required />
          </Field>
          <Field label="Category" name="category" className="min-w-44">
            <Select name="category" defaultValue={s?.category ?? "FRONTEND"}>
              {SKILL_CATEGORIES.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Order" name="order" className="w-20">
            <Input name="order" type="number" min={0} defaultValue={s?.order ?? 99} />
          </Field>
          <div className="pb-2.5">
            <Checkbox name="professional" label="Used at work" defaultChecked={s?.professional} />
          </div>
          <SubmitButton size="md" variant={s ? "outline" : "primary"} pendingText="…">
            {s ? "Save" : "Add"}
          </SubmitButton>
        </>
      )}
    </ActionForm>
  );
}
