"use client";
import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Copy, Paperclip } from "lucide-react";
import { submitInquiry, type InquiryState } from "@/app/actions/inquiry";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { Alert } from "@/components/ui/misc";
import { BUDGETS, PROJECT_CATEGORIES } from "@/lib/constants";

type Props = {
  services: { id: string; title: string }[];
  defaults: { serviceId?: string; category?: string; fullName?: string; email?: string; phone?: string; company?: string };
  signedIn: boolean;
};

export function InquiryForm({ services, defaults, signedIn }: Props) {
  const [state, action] = useActionState<InquiryState, FormData>(submitInquiry, {});
  const [fileName, setFileName] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const e = state.errors ?? {};
  const err = (k: string) => (e[k] ? { "aria-invalid": true as const, "aria-describedby": `${k}-error` } : {});

  if (state.ok) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="card flex flex-col items-center px-6 py-16 text-center md:px-16">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.1 }}>
          <CheckCircle2 className="size-14" strokeWidth={1.4} />
        </motion.div>
        <h2 className="mt-6 font-display text-3xl font-semibold tracking-tight">Request received.</h2>
        <p className="mt-3 max-w-md text-muted">
          Thank you! We&apos;ll review your project and get back to you within 24–48 hours.
          {state.emailSent ? " A confirmation email is on its way." : ""}
        </p>
        <div className="mt-8 rounded-2xl border border-border bg-bg-2 px-6 py-4">
          <p className="font-mono text-[11px] uppercase tracking-widest text-muted">Your inquiry ID</p>
          <div className="mt-1 flex items-center gap-3">
            <p className="font-mono text-2xl font-semibold tracking-wider">{state.reference}</p>
            <button
              type="button"
              aria-label="Copy inquiry ID"
              onClick={() => {
                navigator.clipboard.writeText(state.reference ?? "");
                setCopied(true);
              }}
              className="text-muted hover:text-fg"
            >
              <Copy className="size-4" />
            </button>
          </div>
          {copied && <p className="mt-1 text-xs text-muted">Copied</p>}
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={signedIn ? "/dashboard/inquiries" : "/register"} className="inline-flex h-11 items-center rounded-full bg-fg px-6 text-sm font-medium text-bg">
            {signedIn ? "Track in dashboard" : "Create an account to track it"}
          </Link>
          <Link href="/" className="inline-flex h-11 items-center rounded-full border border-border px-6 text-sm">
            Back to home
          </Link>
        </div>
      </motion.div>
    );
  }

  return (
    <form ref={formRef} action={action} className="card grid gap-5 p-6 md:grid-cols-2 md:p-10" noValidate={false}>
      {/* Honeypot */}
      <div className="hidden" aria-hidden>
        <label>
          Website <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <fieldset className="contents">
        <legend className="mb-1 font-mono text-xs uppercase tracking-widest text-muted md:col-span-2">01 — About you</legend>
        <Field label="Full name" name="fullName" error={e.fullName} required>
          <Input id="fullName" name="fullName" autoComplete="name" defaultValue={defaults.fullName} required {...err("fullName")} />
        </Field>
        <Field label="Email" name="email" error={e.email} required>
          <Input id="email" name="email" type="email" autoComplete="email" defaultValue={defaults.email} required {...err("email")} />
        </Field>
        <Field label="Phone number" name="phone" error={e.phone} required>
          <Input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+91 …" defaultValue={defaults.phone} required {...err("phone")} />
        </Field>
        <Field label="Company name" name="company" error={e.company} hint="Optional">
          <Input id="company" name="company" autoComplete="organization" defaultValue={defaults.company} />
        </Field>
      </fieldset>

      <fieldset className="contents">
        <legend className="mb-1 mt-4 font-mono text-xs uppercase tracking-widest text-muted md:col-span-2">02 — Your project</legend>
        <Field label="Project title" name="title" error={e.title} className="md:col-span-2" required>
          <Input id="title" name="title" placeholder="e.g. Booking platform for a car showroom" required {...err("title")} />
        </Field>
        <Field label="Project category" name="category" error={e.category} required>
          <Select id="category" name="category" defaultValue={defaults.category ?? ""} required {...err("category")}>
            <option value="" disabled>
              Choose a category
            </option>
            {PROJECT_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <Field label="Related service" name="serviceId" hint="Optional">
          <Select id="serviceId" name="serviceId" defaultValue={defaults.serviceId ?? ""}>
            <option value="">Not sure / multiple</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Project description" name="description" error={e.description} className="md:col-span-2" required hint="Goals, key features, users, any references.">
          <Textarea id="description" name="description" rows={6} required minLength={30} {...err("description")} />
        </Field>
        <Field label="Estimated budget" name="budget" error={e.budget} required>
          <Select id="budget" name="budget" defaultValue="" required {...err("budget")}>
            <option value="" disabled>
              Choose a range
            </option>
            {BUDGETS.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </Select>
        </Field>
        <Field label="Expected deadline" name="deadline" error={e.deadline} hint="Optional">
          <Input id="deadline" name="deadline" type="date" min={new Date().toISOString().slice(0, 10)} {...err("deadline")} />
        </Field>
        <Field label="Attachment" name="attachment" error={e.attachment} hint="PDF, DOCX, ZIP, TXT or image · max 10 MB">
          <label htmlFor="attachment" className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border bg-bg-2/60 px-4 text-sm text-muted transition hover:border-fg/40">
            <Paperclip className="size-4 shrink-0" />
            <span className="truncate">{fileName ?? "Choose a file…"}</span>
          </label>
          <input
            id="attachment"
            name="attachment"
            type="file"
            className="sr-only"
            accept=".pdf,.docx,.zip,.txt,.md,.png,.jpg,.jpeg,.webp"
            onChange={(ev) => setFileName(ev.target.files?.[0]?.name ?? null)}
          />
        </Field>
        <Field label="Preferred contact method" name="contactMethod">
          <Select id="contactMethod" name="contactMethod" defaultValue="EMAIL">
            <option value="EMAIL">Email</option>
            <option value="PHONE">Phone call</option>
            <option value="WHATSAPP">WhatsApp</option>
            <option value="VIDEO_CALL">Video call</option>
          </Select>
        </Field>
      </fieldset>

      {state.message && !state.ok && (
        <div className="md:col-span-2">
          <Alert tone="error">{state.message}</Alert>
        </div>
      )}

      <div className="flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between md:col-span-2">
        <p className="text-xs text-muted">
          By submitting you agree to our{" "}
          <Link href="/privacy" className="underline underline-offset-4">
            privacy policy
          </Link>
          . We never share your details.
        </p>
        <SubmitButton size="lg" pendingText="Sending request…">
          Send project request
        </SubmitButton>
      </div>
    </form>
  );
}
