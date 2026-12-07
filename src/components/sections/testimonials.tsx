"use client";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useActionState, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, MessageSquarePlus, Quote, Star, X } from "lucide-react";
import { submitTestimonial, type FormState } from "@/app/actions/public";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { Alert } from "@/components/ui/misc";

type T = { id: string; clientName: string; clientPhoto: string | null; company: string | null; projectName: string | null; feedback: string; rating: number };

function Stars({ n }: { n: number }) {
  return (
    <div className="flex gap-0.5" aria-label={`${n} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={`size-4 ${i < n ? "fill-fg text-fg" : "text-border"}`} />
      ))}
    </div>
  );
}

function SubmitForm({ onClose }: { onClose: () => void }) {
  const [state, action] = useActionState<FormState, FormData>(submitTestimonial, {});
  if (state.ok) return <Alert tone="success">{state.message}</Alert>;
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <Field label="Your name" name="clientName" error={state.errors?.clientName} required>
        <Input id="clientName" name="clientName" required />
      </Field>
      <Field label="Email (not shown publicly)" name="clientEmail" error={state.errors?.clientEmail} required>
        <Input id="clientEmail" name="clientEmail" type="email" required />
      </Field>
      <Field label="Company" name="company" error={state.errors?.company}>
        <Input id="company" name="company" />
      </Field>
      <Field label="Project" name="projectName" error={state.errors?.projectName}>
        <Input id="projectName" name="projectName" />
      </Field>
      <Field label="Rating" name="rating" className="sm:col-span-2">
        <Select id="rating" name="rating" defaultValue="5">
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} star{n > 1 ? "s" : ""}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Your feedback" name="feedback" error={state.errors?.feedback} className="sm:col-span-2" required>
        <Textarea id="feedback" name="feedback" required minLength={20} />
      </Field>
      {state.message && (
        <div className="sm:col-span-2">
          <Alert tone="error">{state.message}</Alert>
        </div>
      )}
      <div className="flex gap-2 sm:col-span-2">
        <SubmitButton pendingText="Sending…">Submit feedback</SubmitButton>
        <button type="button" onClick={onClose} className="h-10 rounded-full px-4 text-sm text-muted hover:text-fg">
          Cancel
        </button>
      </div>
    </form>
  );
}

export function Testimonials({ items }: { items: T[] }) {
  const [i, setI] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (items.length < 2 || paused) return;
    const t = setInterval(() => setI((x) => (x + 1) % items.length), 7000);
    return () => clearInterval(t);
  }, [items.length, paused]);
  const t = items[i];

  return (
    <div>
      {items.length > 0 ? (
        <div className="card relative overflow-hidden p-8 md:p-14" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <Quote className="absolute right-8 top-8 size-24 text-fg/[.04]" />
          <AnimatePresence mode="wait">
            <motion.figure key={t.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.5 }}>
              <Stars n={t.rating} />
              <blockquote className="mt-6 max-w-4xl font-display text-2xl leading-snug tracking-tight md:text-3xl">“{t.feedback}”</blockquote>
              <figcaption className="mt-8 flex items-center gap-4">
                {t.clientPhoto ? (
                  <Image src={t.clientPhoto} alt={t.clientName} width={48} height={48} className="size-12 rounded-full object-cover" />
                ) : (
                  <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft font-display font-semibold text-accent">{t.clientName[0]}</span>
                )}
                <div>
                  <p className="font-medium">{t.clientName}</p>
                  <p className="text-sm text-muted">{[t.company, t.projectName].filter(Boolean).join(" · ")}</p>
                </div>
              </figcaption>
            </motion.figure>
          </AnimatePresence>
          {items.length > 1 && (
            <div className="mt-10 flex items-center gap-3">
              <button aria-label="Previous testimonial" onClick={() => setI((x) => (x - 1 + items.length) % items.length)} className="flex size-10 items-center justify-center rounded-full border border-border hover:bg-fg/5">
                <ChevronLeft className="size-4" />
              </button>
              <button aria-label="Next testimonial" onClick={() => setI((x) => (x + 1) % items.length)} className="flex size-10 items-center justify-center rounded-full border border-border hover:bg-fg/5">
                <ChevronRight className="size-4" />
              </button>
              <span className="ml-2 font-mono text-xs text-muted">
                {String(i + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
              </span>
            </div>
          )}
        </div>
      ) : (
        <div className="card border-dashed p-10 text-center md:p-14">
          <p className="font-display text-2xl font-semibold tracking-tight">Client stories are on their way.</p>
          <p className="mx-auto mt-3 max-w-lg text-sm text-muted">
            We only publish real, verified feedback from people we&apos;ve worked with. Worked with us? We&apos;d love to hear from you.
          </p>
        </div>
      )}

      <div className="mt-6">
        {formOpen ? (
          <div className="card p-6 md:p-8">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Share your experience</h3>
              <button aria-label="Close" onClick={() => setFormOpen(false)} className="text-muted hover:text-fg">
                <X className="size-5" />
              </button>
            </div>
            <SubmitForm onClose={() => setFormOpen(false)} />
          </div>
        ) : (
          <button onClick={() => setFormOpen(true)} className="inline-flex items-center gap-2 text-sm text-muted underline-offset-4 hover:text-fg hover:underline">
            <MessageSquarePlus className="size-4" /> Worked with us? Leave a testimonial
          </button>
        )}
      </div>
    </div>
  );
}
