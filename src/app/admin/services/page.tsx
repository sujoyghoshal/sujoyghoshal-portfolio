import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { EditDisclosure, ServiceForm } from "@/components/dashboard/content-forms";
import { InlineAction } from "@/components/dashboard/action-form";
import { deleteService, saveService } from "@/app/actions/admin/content";
import { formatMoney } from "@/lib/utils";

export default async function AdminServices() {
  const services = await db.service.findMany({ orderBy: { order: "asc" } });
  return (
    <>
      <PageHeader title="Services" description="Descriptions, technologies, deliverables, timelines and starting prices shown on the site." />
      <div className="space-y-3">
        {services.map((s) => (
          <EditDisclosure
            key={s.id}
            summary={
              <div className="flex flex-1 flex-wrap items-center gap-3">
                <span className="font-medium">{s.title}</span>
                <span className="text-sm text-muted">{s.startingPrice != null ? `from ${formatMoney(s.startingPrice, s.currency)}${s.priceNote ? ` ${s.priceNote}` : ""}` : "custom quote"}</span>
                {!s.published && <Badge>Hidden</Badge>}
              </div>
            }
          >
            <ServiceForm action={saveService.bind(null, s.id)} s={s} />
            <InlineAction action={deleteService.bind(null, s.id)} confirm={`Delete “${s.title}”?`} className="mt-4 block">
              <button className="text-xs text-red-500 hover:underline">Delete service</button>
            </InlineAction>
          </EditDisclosure>
        ))}
        <EditDisclosure summary={<span className="font-medium">+ Add a service</span>}>
          <ServiceForm action={saveService.bind(null, null)} />
        </EditDisclosure>
      </div>
    </>
  );
}
