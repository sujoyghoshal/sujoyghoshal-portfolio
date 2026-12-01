import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { EditDisclosure, TestimonialForm } from "@/components/dashboard/content-forms";
import { InlineAction } from "@/components/dashboard/action-form";
import { SubmitButton } from "@/components/ui/submit-button";
import { deleteTestimonial, saveTestimonial, toggleTestimonial } from "@/app/actions/admin/content";
import { formatDate } from "@/lib/utils";

export default async function AdminTestimonials() {
  const rows = await db.testimonial.findMany({ orderBy: [{ published: "asc" }, { createdAt: "desc" }] });
  return (
    <>
      <PageHeader title="Testimonials" description="Public submissions arrive unpublished. Only publish genuine feedback from real clients." />
      <div className="space-y-3">
        {rows.map((t) => (
          <EditDisclosure
            key={t.id}
            summary={
              <div className="flex flex-1 flex-wrap items-center gap-3">
                <span className="font-medium">{t.clientName}</span>
                <span className="text-xs text-muted">
                  {[t.company, t.projectName].filter(Boolean).join(" · ")} · {"★".repeat(t.rating)} · {formatDate(t.createdAt)}
                </span>
                {t.published ? <Badge tone="green">Published</Badge> : <Badge tone="amber">Awaiting review</Badge>}
              </div>
            }
          >
            <p className="mb-4 rounded-xl bg-bg-2 p-4 text-sm italic text-muted">“{t.feedback}”{t.clientEmail && <span className="mt-2 block not-italic">Submitted by {t.clientEmail}</span>}</p>
            <div className="mb-5 flex gap-2">
              <InlineAction action={toggleTestimonial.bind(null, t.id)}>
                <SubmitButton size="sm" variant={t.published ? "outline" : "primary"}>
                  {t.published ? "Unpublish" : "Approve & publish"}
                </SubmitButton>
              </InlineAction>
              <InlineAction action={deleteTestimonial.bind(null, t.id)} confirm="Delete this testimonial?">
                <SubmitButton size="sm" variant="ghost" className="text-red-500">
                  Delete
                </SubmitButton>
              </InlineAction>
            </div>
            <TestimonialForm action={saveTestimonial.bind(null, t.id)} t={t} />
          </EditDisclosure>
        ))}
        <EditDisclosure summary={<span className="font-medium">+ Add a testimonial</span>}>
          <TestimonialForm action={saveTestimonial.bind(null, null)} />
        </EditDisclosure>
      </div>
    </>
  );
}
