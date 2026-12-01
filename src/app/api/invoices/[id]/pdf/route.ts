import { NextResponse } from "next/server";
import { currentUser } from "@/lib/rbac";
import { db } from "@/lib/db";
import { renderInvoicePdf } from "@/lib/invoice-pdf";
import { getSettings } from "@/lib/settings";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) return NextResponse.redirect(new URL(`/login?callbackUrl=/dashboard/payments`, process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"));
  const inv = await db.invoice.findUnique({
    where: { id },
    include: { user: { include: { profile: true } }, payment: { include: { milestone: { include: { quotation: true } } } } },
  });
  if (!inv || (inv.userId !== user.id && user.role !== "ADMIN")) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { invoice: seller, contact } = await getSettings();
  const bytes = await renderInvoicePdf({
    number: inv.number,
    issuedAt: inv.issuedAt,
    currency: inv.currency,
    amount: inv.amount,
    seller: { name: seller.legalName, address: seller.address, email: contact.email, taxId: seller.taxId, footer: seller.footer },
    buyer: {
      name: inv.user.name ?? inv.user.email,
      email: inv.user.email,
      company: inv.user.profile?.company,
      address: inv.user.profile?.address,
      gstin: inv.user.profile?.gstin,
    },
    quotation: { number: inv.payment.milestone.quotation.number, title: inv.payment.milestone.quotation.title, total: inv.payment.milestone.quotation.total },
    milestone: { title: inv.payment.milestone.title, kind: inv.payment.milestone.kind },
    payment: {
      provider: inv.payment.provider,
      providerPaymentId: inv.payment.providerPaymentId,
      paidAt: inv.payment.paidAt,
      status: inv.payment.status,
      refundedAmount: inv.payment.refundedAmount,
    },
  });
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${inv.number}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
