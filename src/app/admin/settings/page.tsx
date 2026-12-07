import { getSettings } from "@/lib/settings";
import { integrations, env, firebasePhoneConfig } from "@/lib/env";
import { PageHeader } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { SettingsForm } from "@/components/dashboard/settings-form";
import { saveSettings } from "@/app/actions/admin/content";

function Status({ ok, label, hint }: { ok: boolean; label: string; hint: string }) {
  return (
    <li className="flex items-start justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="font-mono text-[11px] text-muted">{hint}</p>
      </div>
      {ok ? <Badge tone="green">Configured</Badge> : <Badge tone="amber">Not set</Badge>}
    </li>
  );
}

export default async function AdminSettings() {
  const s = await getSettings();
  return (
    <>
      <PageHeader title="Settings" description="Website configuration. Secrets live in environment variables and are never shown here." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-6">
            <h2 className="mb-4 font-medium">Website</h2>
            <SettingsForm
              action={saveSettings.bind(null, "general")}
              values={s.general}
              fields={[
                { name: "brandName", label: "Brand name" },
                { name: "tagline", label: "Tagline" },
                { name: "availability", label: "Availability", type: "select", options: [["available", "Available"], ["limited", "Limited availability"], ["unavailable", "Not taking projects"]] },
                { name: "availabilityText", label: "Availability text" },
                { name: "allowRegistration", label: "Allow new client registrations", type: "checkbox" },
                { name: "razorpayEnabled", label: "Enable Razorpay checkout", type: "checkbox", hint: "Requires RAZORPAY_* env vars" },
                { name: "stripeEnabled", label: "Enable Stripe checkout", type: "checkbox", hint: "Requires STRIPE_* env vars" },
              ]}
            />
          </section>
          <section className="card p-6">
            <h2 className="mb-4 font-medium">SEO</h2>
            <SettingsForm
              action={saveSettings.bind(null, "seo")}
              values={s.seo}
              fields={[
                { name: "title", label: "Default title (≤ 70 chars)", full: true },
                { name: "description", label: "Meta description (≤ 170 chars)", type: "textarea", rows: 2 },
                { name: "keywords", label: "Keywords (comma separated)", full: true },
              ]}
            />
          </section>
          <section className="card p-6">
            <h2 className="mb-4 font-medium">Invoice details</h2>
            <SettingsForm
              action={saveSettings.bind(null, "invoice")}
              values={s.invoice}
              fields={[
                { name: "legalName", label: "Legal / business name" },
                { name: "taxId", label: "GSTIN / Tax ID" },
                { name: "address", label: "Business address", type: "textarea", rows: 2 },
                { name: "footer", label: "Invoice footer", full: true },
              ]}
            />
          </section>
        </div>
        <aside className="space-y-6">
          <section className="card p-6">
            <h2 className="font-medium">Integrations</h2>
            <ul className="mt-2 divide-y divide-border">
              <Status ok={integrations.google} label="Google sign-in" hint="AUTH_GOOGLE_ID / SECRET" />
              <Status ok={integrations.github} label="GitHub sign-in" hint="AUTH_GITHUB_ID / SECRET" />
              <Status ok={integrations.linkedin} label="LinkedIn sign-in" hint="AUTH_LINKEDIN_ID / SECRET" />
              <Status ok={Boolean(firebasePhoneConfig)} label="Mobile OTP (Firebase)" hint="FIREBASE_API_KEY / FIREBASE_PROJECT_ID" />
              <Status ok={integrations.resend || integrations.smtp} label={`Email (${integrations.resend ? "Resend" : integrations.smtp ? "SMTP" : "—"})`} hint="RESEND_API_KEY or SMTP_*" />
              <Status ok={integrations.cloudinary} label="Cloudinary storage" hint="CLOUDINARY_*" />
              <Status ok={integrations.razorpay} label="Razorpay" hint="RAZORPAY_KEY_ID / SECRET" />
              <Status ok={integrations.razorpayWebhook} label="Razorpay webhook" hint="RAZORPAY_WEBHOOK_SECRET" />
              <Status ok={integrations.stripe} label="Stripe" hint="STRIPE_SECRET_KEY" />
              <Status ok={integrations.stripeWebhook} label="Stripe webhook" hint="STRIPE_WEBHOOK_SECRET" />
            </ul>
          </section>
          <section className="card p-6 text-sm">
            <h2 className="mb-3 font-medium">Authentication</h2>
            <p className="text-muted">Admins are granted by email via <code className="font-mono text-xs">ADMIN_EMAILS</code>, or by changing a user&apos;s role in Clients.</p>
            <ul className="mt-3 space-y-1 font-mono text-xs">
              {env.adminEmails.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-muted">Webhook URLs:</p>
            <ul className="mt-1 space-y-1 break-all font-mono text-[11px]">
              <li>{env.siteUrl}/api/webhooks/razorpay</li>
              <li>{env.siteUrl}/api/webhooks/stripe</li>
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
