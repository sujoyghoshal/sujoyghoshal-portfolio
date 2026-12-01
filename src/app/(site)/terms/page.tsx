import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Terms & Conditions", alternates: { canonical: "/terms" } };

export default async function Terms() {
  const { contact, general } = await getSettings();
  return (
    <LegalPage
      title="Terms & Conditions"
      updated="1 December 2026"
      sections={[
        { h: "Scope of work", p: ["Every engagement is defined by a written quotation that lists the deliverables, price and payment schedule. Work outside that scope is quoted separately."] },
        { h: "Quotations", p: ["Quotations are valid until the date shown on them. Accepting a quotation in your dashboard confirms the scope and payment schedule."] },
        {
          h: "Payments",
          p: [
            "Payments follow the milestone schedule in the accepted quotation (for example an advance, intermediate milestones and a final payment). Indian clients pay via Razorpay; international clients may pay via Stripe.",
            "Work begins once the advance payment is confirmed by the payment provider. An invoice is issued automatically for each successful payment.",
          ],
        },
        { h: "Refunds", p: ["Advance payments cover planning and reserved time and are refundable only for work not yet started. Refunds for later milestones are assessed case-by-case based on work delivered. Approved refunds are returned to the original payment method via the provider."] },
        { h: "Intellectual property", p: ["On full payment, ownership of the custom code and assets created for you transfers to you. We may reuse general, non-confidential know-how and open-source components, and may list the project in our portfolio unless you ask us not to."] },
        { h: "Confidentiality", p: ["We keep your business information and source code confidential and will sign an NDA on request."] },
        { h: "Liability", p: [`${general.brandName}'s total liability for any project is limited to the amount paid for that project. We are not liable for indirect or consequential losses.`] },
        { h: "Contact", p: [`Questions about these terms: ${contact.email}.`] },
      ]}
    />
  );
}
