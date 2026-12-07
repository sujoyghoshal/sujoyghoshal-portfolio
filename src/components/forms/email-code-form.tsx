"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { loginWithEmailCodeAction, requestEmailLoginCodeAction } from "@/app/actions/auth";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit-button";

const emptyCode = () => Array<string>(6).fill("");

export function EmailCodeForm({ callbackUrl }: { callbackUrl: string }) {
  const [delivery, send] = useActionState(requestEmailLoginCodeAction, {});
  const [verification, verify, verifying] = useActionState(loginWithEmailCodeAction, {});
  const [email, setEmail] = useState(delivery.email ?? "");
  const [digits, setDigits] = useState(emptyCode);
  const [remaining, setRemaining] = useState(0);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const sent = delivery.ok && delivery.email === email.trim().toLowerCase();
  const code = digits.join("");

  useEffect(() => {
    if (!delivery.retryAt || !sent) return;
    const sync = () => setRemaining(Math.max(0, Math.ceil((delivery.retryAt! - Date.now()) / 1000)));
    sync();
    const timer = window.setInterval(sync, 500);
    return () => window.clearInterval(timer);
  }, [delivery.retryAt, sent]);

  useEffect(() => {
    if (sent) boxes.current[0]?.focus();
  }, [sent, delivery.retryAt]);

  function enter(index: number, value: string) {
    const numbers = value.replace(/\D/g, "").slice(0, 6);
    const start = numbers.length === 6 ? 0 : index;
    setDigits((previous) => previous.map((digit, position) => (
      position >= start && position < start + Math.max(1, numbers.length) ? numbers[position - start] ?? "" : digit
    )));
    if (numbers) boxes.current[Math.min(start + numbers.length, 5)]?.focus();
  }

  return (
    <div className="space-y-4">
      <form action={send} className="space-y-4" onSubmit={() => setDigits(emptyCode())}>
        <Field label="Email" name="otp-email" error={delivery.errors?.email}>
          <Input id="otp-email" name="email" type="email" autoComplete="email" maxLength={254} value={email} onChange={(event) => { setEmail(event.target.value); setDigits(emptyCode()); }} required readOnly={sent || undefined} />
        </Field>
        {!sent && delivery.message && <Alert tone="error">{delivery.message}</Alert>}
        {sent ? (
          <div className="flex flex-wrap justify-between gap-2">
            <button type="button" className="min-h-10 text-sm underline underline-offset-4" onClick={() => { setEmail(""); setDigits(emptyCode()); document.getElementById("otp-email")?.focus(); }}>Change email</button>
            <SubmitButton variant="outline" disabled={remaining > 0} pendingText="Sending…">{remaining > 0 ? `Resend in ${remaining}s` : "Resend code"}</SubmitButton>
          </div>
        ) : <SubmitButton className="w-full" size="lg" pendingText="Sending…">Continue with Email OTP</SubmitButton>}
      </form>
      {sent && (
        <form action={verify} className="space-y-4">
          <Alert tone="success">{delivery.message}</Alert>
          <input type="hidden" name="email" value={delivery.email} />
          <input type="hidden" name="code" value={code} />
          <input type="hidden" name="callbackUrl" value={callbackUrl} />
          <fieldset disabled={verifying}>
            <legend className="mb-2 text-sm font-medium">Six-digit code</legend>
            <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
              {digits.map((digit, index) => (
                <Input key={index} ref={(element) => { boxes.current[index] = element; }} aria-label={`Digit ${index + 1} of 6`} type="text" inputMode="numeric" autoComplete={index === 0 ? "one-time-code" : "off"} value={digit} className="min-w-0 px-0 text-center text-base tabular-nums" onFocus={(event) => event.target.select()} onChange={(event) => enter(index, event.target.value)} onPaste={(event) => { event.preventDefault(); enter(index, event.clipboardData.getData("text")); }} onKeyDown={(event) => {
                  if (event.key === "Backspace" && !digit && index > 0) {
                    event.preventDefault();
                    enter(index - 1, "");
                    boxes.current[index - 1]?.focus();
                  }
                  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                    event.preventDefault();
                    boxes.current[index + (event.key === "ArrowLeft" ? -1 : 1)]?.focus();
                  }
                }} />
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">The code expires in 5 minutes.</p>
          </fieldset>
          {verification.message && <Alert tone="error">{verification.message}</Alert>}
          <SubmitButton size="lg" className="w-full" disabled={code.length !== 6} pendingText="Verifying…">Verify and sign in</SubmitButton>
        </form>
      )}
    </div>
  );
}
