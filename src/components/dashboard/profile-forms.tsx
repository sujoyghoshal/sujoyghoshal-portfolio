"use client";
import { ActionForm } from "./action-form";
import { changePassword, updateProfile } from "@/app/actions/client";
import { Field, IndianMobileInput, Input, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";

export function ProfileForms({
  user,
  profile,
  hasPassword,
  providers,
}: {
  user: { name: string; email: string };
  profile: { phone: string; company: string; country: string; address: string; gstin: string };
  hasPassword: boolean;
  providers: string[];
}) {
  const indianMobile = !profile.phone || profile.phone.startsWith("+91");
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="card p-6 lg:col-span-2">
        <h2 className="mb-5 font-medium">Personal & billing details</h2>
        <ActionForm action={updateProfile} className="grid gap-4 space-y-0 sm:grid-cols-2">
          {(e) => (
            <>
              <Field label="Full name" name="name" error={e.name}>
                <Input id="name" name="name" defaultValue={user.name} required />
              </Field>
              <Field label="Email" name="email" hint="Contact us to change your email.">
                <Input id="email" value={user.email} disabled readOnly />
              </Field>
              <Field label="Mobile number" name={indianMobile ? "mobile" : "phone"} error={indianMobile ? e.mobile : e.phone}>
                {indianMobile ? <IndianMobileInput name="mobile" defaultValue={profile.phone} /> : <Input id="phone" name="phone" type="tel" autoComplete="tel" defaultValue={profile.phone} />}
              </Field>
              <Field label="Company" name="company" error={e.company}>
                <Input id="company" name="company" defaultValue={profile.company} />
              </Field>
              <Field label="Country" name="country" error={e.country}>
                <Input id="country" name="country" defaultValue={profile.country} />
              </Field>
              <Field label="GSTIN / Tax ID" name="gstin" error={e.gstin}>
                <Input id="gstin" name="gstin" defaultValue={profile.gstin} />
              </Field>
              <Field label="Billing address" name="address" error={e.address} className="sm:col-span-2">
                <Textarea id="address" name="address" defaultValue={profile.address} rows={3} />
              </Field>
              <div className="sm:col-span-2">
                <SubmitButton pendingText="Saving…">Save profile</SubmitButton>
              </div>
            </>
          )}
        </ActionForm>
      </section>
      <section className="card h-fit p-6">
        <h2 className="font-medium">{hasPassword ? "Change password" : "Set a password"}</h2>
        {providers.includes("google") && <p className="mt-1 text-xs text-muted">Signed in with Google.</p>}
        <ActionForm action={changePassword} resetOnSuccess className="mt-5">
          {(e) => (
            <>
              {hasPassword && (
                <Field label="Current password" name="current" error={e.current}>
                  <Input id="current" name="current" type="password" autoComplete="current-password" required />
                </Field>
              )}
              <Field label="New password" name="password" error={e.password}>
                <Input id="password" name="password" type="password" autoComplete="new-password" required />
              </Field>
              <Field label="Confirm" name="confirm" error={e.confirm}>
                <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
              </Field>
              <SubmitButton pendingText="Updating…">Update password</SubmitButton>
            </>
          )}
        </ActionForm>
      </section>
    </div>
  );
}
