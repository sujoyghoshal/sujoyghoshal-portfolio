import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui/misc";
import { QuotationBuilder } from "@/components/dashboard/quotation-builder";

export default async function NewQuotation({ searchParams }: { searchParams: Promise<{ inquiry?: string }> }) {
  const { inquiry: inquiryId } = await searchParams;
  const [clients, inquiry] = await Promise.all([
    db.user.findMany({ where: { role: "CLIENT", disabled: false }, orderBy: { createdAt: "desc" }, select: { id: true, name: true, email: true }, take: 500 }),
    inquiryId ? db.inquiry.findUnique({ where: { id: inquiryId } }) : null,
  ]);
  return (
    <>
      <PageHeader title="New quotation" description={inquiry ? `For inquiry ${inquiry.reference}` : "Build a quotation with line items and a payment schedule."} />
      <QuotationBuilder
        clients={clients.map((c) => ({ id: c.id, label: c.name ? `${c.name} · ${c.email}` : c.email }))}
        inquiry={
          inquiry
            ? {
                id: inquiry.id,
                title: inquiry.title,
                description: inquiry.description,
                clientId: inquiry.userId,
                clientLabel: `${inquiry.fullName} · ${inquiry.email}`,
                currency: inquiry.budget.includes("$") ? "USD" : "INR",
              }
            : undefined
        }
      />
    </>
  );
}
