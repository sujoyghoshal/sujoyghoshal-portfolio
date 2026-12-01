"use client";
import Image from "next/image";
import { ActionForm, type ActionState } from "./action-form";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";

type P = {
  title: string;
  slug: string;
  summary: string;
  description: string;
  categoryId: string;
  kind: string;
  technologies: string[];
  liveUrl: string | null;
  githubUrl: string | null;
  challenges: string | null;
  solutions: string | null;
  featured: boolean;
  published: boolean;
  order: number;
  coverImage: string | null;
  images: string[];
};

export function ProjectForm({ action, categories, project }: { action: (s: ActionState, fd: FormData) => Promise<ActionState>; categories: { id: string; name: string }[]; project?: P }) {
  const p = project;
  return (
    <ActionForm action={action}>
      {(e) => (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card grid gap-4 p-6 sm:grid-cols-2 lg:col-span-2">
            <Field label="Title" name="title" error={e.title} required>
              <Input id="title" name="title" defaultValue={p?.title} required />
            </Field>
            <Field label="URL slug" name="slug" error={e.slug} hint="Leave blank to generate from the title">
              <Input id="slug" name="slug" defaultValue={p?.slug} pattern="[a-z0-9-]*" />
            </Field>
            <Field label="Summary (cards & SEO)" name="summary" error={e.summary} className="sm:col-span-2" required>
              <Textarea id="summary" name="summary" defaultValue={p?.summary} rows={2} maxLength={300} required />
            </Field>
            <Field label="Description" name="description" error={e.description} className="sm:col-span-2" hint="Blank line = new paragraph" required>
              <Textarea id="description" name="description" defaultValue={p?.description} rows={8} required />
            </Field>
            <Field label="Challenges" name="challenges" error={e.challenges} className="sm:col-span-2">
              <Textarea id="challenges" name="challenges" defaultValue={p?.challenges ?? ""} rows={4} />
            </Field>
            <Field label="Solution" name="solutions" error={e.solutions} className="sm:col-span-2">
              <Textarea id="solutions" name="solutions" defaultValue={p?.solutions ?? ""} rows={4} />
            </Field>
            <Field label="Technologies" name="technologies" error={e.technologies} className="sm:col-span-2" hint="Comma separated — use the same names as your skills so the skill indicators count them">
              <Input id="technologies" name="technologies" defaultValue={p?.technologies.join(", ")} />
            </Field>
            <Field label="Live demo URL" name="liveUrl" error={e.liveUrl}>
              <Input id="liveUrl" name="liveUrl" type="url" defaultValue={p?.liveUrl ?? ""} placeholder="https://" />
            </Field>
            <Field label="GitHub repository URL" name="githubUrl" error={e.githubUrl}>
              <Input id="githubUrl" name="githubUrl" type="url" defaultValue={p?.githubUrl ?? ""} placeholder="https://github.com/…" />
            </Field>
          </div>
          <div className="space-y-6">
            <div className="card space-y-4 p-6">
              <Field label="Category" name="categoryId" error={e.categoryId}>
                <Select id="categoryId" name="categoryId" defaultValue={p?.categoryId ?? ""} required>
                  <option value="" disabled>
                    Choose…
                  </option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Type" name="kind">
                <Select id="kind" name="kind" defaultValue={p?.kind ?? "PERSONAL"}>
                  <option value="PERSONAL">Personal project</option>
                  <option value="CLIENT">Client project</option>
                  <option value="PROFESSIONAL">Professional work</option>
                </Select>
              </Field>
              <Field label="Sort order" name="order">
                <Input id="order" name="order" type="number" min={0} defaultValue={p?.order ?? 0} />
              </Field>
              <div className="flex flex-col gap-2">
                <Checkbox name="published" label="Published" defaultChecked={p?.published ?? true} />
                <Checkbox name="featured" label="Featured" defaultChecked={p?.featured ?? false} />
              </div>
            </div>
            <div className="card space-y-4 p-6">
              <Field label="Cover screenshot" name="cover" error={e.cover} hint="JPG, PNG or WebP · max 5 MB">
                {p?.coverImage && (
                  <div className="relative mb-2 aspect-video overflow-hidden rounded-lg border border-border">
                    <Image src={p.coverImage} alt="" fill sizes="300px" className="object-cover" />
                  </div>
                )}
                <Input id="cover" name="cover" type="file" accept="image/jpeg,image/png,image/webp" />
              </Field>
              {p?.coverImage && <Checkbox name="removeCover" label="Remove cover" />}
              <Field label="Add gallery screenshots" name="gallery" hint="Select multiple">
                <Input id="gallery" name="gallery" type="file" multiple accept="image/jpeg,image/png,image/webp" />
              </Field>
              {p && p.images.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {p.images.map((src) => (
                    <label key={src} className="block text-xs">
                      <div className="relative aspect-video overflow-hidden rounded-md border border-border">
                        <Image src={src} alt="" fill sizes="150px" className="object-cover" />
                      </div>
                      <span className="mt-1 flex items-center gap-1.5">
                        <input type="checkbox" name="removeImage" value={src} /> remove
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
            <SubmitButton className="w-full" pendingText="Saving…">
              {p ? "Save project" : "Create project"}
            </SubmitButton>
          </div>
        </div>
      )}
    </ActionForm>
  );
}
