import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };

export default async function Privacy() {
  const { contact, general } = await getSettings();
  return (
    <LegalPage
      title="Privacy Policy"
      updated="1 December 2026"
      sections={[
        { h: "Who we are", p: [`${general.brandName} ("we", "us") is a freelance software development practice based in ${contact.location}. Contact: ${contact.email}.`] },
        {
          h: "What we collect",
          p: [
            "Project inquiries: your name, email, phone number, company, project details, budget, deadline, preferred contact method and any file you attach.",
            "Accounts: name, email, a securely hashed password, Google profile details if you use Google sign-in, a verified mobile number if you enable phone sign-in, and any billing details you add.",
            "Payments: amounts, status and the reference IDs returned by Razorpay or Stripe. We never receive or store your card, UPI or bank credentials — those are handled entirely by the payment provider.",
            "Security logs: a one-way, salted hash of your IP address for rate limiting and fraud prevention. We do not store raw IP addresses.",
          ],
        },
        { h: "How we use it", p: ["To respond to inquiries, prepare quotations, deliver projects, process payments, issue invoices, and send service emails related to your account. We do not sell your data or send marketing emails without consent."] },
        { h: "Processors", p: ["Hosting (Vercel), database (managed PostgreSQL), file storage (Cloudinary), email delivery (Resend or SMTP), SMS verification (Google Firebase Authentication), payments (Razorpay, Stripe) and Google (if you choose Google sign-in). Each processes data only to provide its service."] },
        { h: "Retention", p: ["Inquiries and project records are kept for as long as needed to provide the service and meet legal / tax obligations (invoices are retained as required by law). You can request deletion of anything not legally required."] },
        { h: "Your rights", p: [`You can access, correct or delete your personal data, or withdraw consent, by emailing ${contact.email}. You can update your profile at any time from your dashboard.`] },
        { h: "Cookies", p: ["We use only essential cookies: a secure session cookie when you sign in, and local storage for your theme preference. No advertising or third-party tracking cookies."] },
      ]}
    />
  );
}
