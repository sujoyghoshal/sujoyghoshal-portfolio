import Image from "next/image";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/ui/misc";
import { ActionForm } from "@/components/dashboard/action-form";
import { Field, Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { uploadMedia } from "@/app/actions/admin/content";
import { LogoMark } from "@/components/brand/logo";
import { formatDate } from "@/lib/utils";
import { integrations } from "@/lib/env";
import { Alert } from "@/components/ui/misc";
import { profilePhotoSource, resumeDownloadSource } from "@/lib/public-media";

export default async function AdminMedia() {
  const { resume, branding } = await getSettings();
  const photo = profilePhotoSource(branding.profilePhoto);
  const download = resumeDownloadSource(resume.url);
  return (
    <>
      <PageHeader title="Resume, photo & logo" description="Upload replacements — the website updates immediately." />
      {!integrations.cloudinary && (
        <div className="mb-6">
          <Alert tone="warn">Cloudinary isn&apos;t configured — uploads are saved to local disk, which works in development but not on Vercel.</Alert>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-6">
          <h2 className="font-medium">Resume (PDF)</h2>
          <p className="mt-1 text-xs text-muted">
            {download ? (
              <>
                Current: <a href={download} target="_blank" rel="noopener noreferrer" className="underline">{resume.fileName}</a>
                {resume.updatedAt ? ` · updated ${formatDate(resume.updatedAt)}` : ""}
              </>
            ) : "Upload a résumé to display the download link."}
          </p>
          <ActionForm action={uploadMedia.bind(null, "resume")} resetOnSuccess className="mt-5">
            <Field label="New resume" name="file" hint="PDF · max 8 MB">
              <Input id="file" name="file" type="file" accept="application/pdf" required />
            </Field>
            <Field label="Download file name" name="fileName">
              <Input id="fileName" name="fileName" defaultValue={resume.fileName} />
            </Field>
            <SubmitButton pendingText="Uploading…">Replace resume</SubmitButton>
          </ActionForm>
        </section>
        <section className="card p-6">
          <h2 className="font-medium">Profile photo</h2>
          {photo && <div className="relative mt-4 aspect-[4/5] w-32 overflow-hidden rounded-xl border border-border">
            <Image src={photo} alt="Current profile photo" fill sizes="128px" className="object-cover object-top" />
          </div>}
          <ActionForm action={uploadMedia.bind(null, "photo")} resetOnSuccess className="mt-5">
            <Field label="New photo" name="file-photo" hint="JPG, PNG or WebP · max 5 MB">
              <Input id="file-photo" name="file" type="file" accept="image/jpeg,image/png,image/webp" required />
            </Field>
            <SubmitButton pendingText="Uploading…">Replace photo</SubmitButton>
          </ActionForm>
        </section>
        <section className="card p-6">
          <h2 className="font-medium">Logo</h2>
          <div className="mt-4 flex items-center gap-4">
            {branding.logoUrl ? (
              <Image src={branding.logoUrl} alt="Current logo" width={48} height={48} className="size-12 rounded-lg object-contain" />
            ) : (
              <LogoMark className="size-12 text-fg" />
            )}
            <p className="text-xs text-muted">{branding.logoUrl ? "Custom uploaded logo mark" : "Default </_ monogram (SVG)"}</p>
          </div>
          <ActionForm action={uploadMedia.bind(null, "logo")} resetOnSuccess className="mt-5">
            <Field label="Upload logo mark" name="file-logo" hint="Square PNG/WebP, transparent background">
              <Input id="file-logo" name="file" type="file" accept="image/png,image/webp" required />
            </Field>
            <SubmitButton pendingText="Uploading…">Replace logo</SubmitButton>
          </ActionForm>
          <p className="mt-4 text-xs text-muted">
            Static brand files: <a className="underline" href="/brand/logo-dark.svg">dark</a> · <a className="underline" href="/brand/logo-light.svg">light</a> · <a className="underline" href="/brand/icon-dark.svg">icon</a> ·{" "}
            <a className="underline" href="/icon.svg">favicon</a>
          </p>
        </section>
      </div>
    </>
  );
}
