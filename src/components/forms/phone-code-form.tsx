"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { Auth, ConfirmationResult, RecaptchaVerifier } from "firebase/auth";
import { linkPhoneWithToken, loginWithPhoneToken } from "@/app/actions/phone";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";
import type { FirebasePhoneConfig } from "@/lib/env";
import { phoneRequestSchema } from "@/lib/validators";

type Purpose = "login" | "link";
const RESEND_SEC = 60;

/** Friendly messages for Firebase Auth error codes; the raw code is logged to the console. */
const FIREBASE_ERRORS: Record<string, string> = {
  "auth/invalid-phone-number": "That mobile number isn't valid. Check it and include the country code.",
  "auth/missing-phone-number": "Enter your mobile number.",
  "auth/too-many-requests": "Too many attempts from this device. Wait a while and try again.",
  "auth/quota-exceeded": "The SMS limit has been reached for now. Try again later or use email sign-in.",
  "auth/captcha-check-failed": "The security check failed. Reload the page and try again.",
  "auth/invalid-app-credential": "The security check failed. Reload the page and try again.",
  "auth/invalid-verification-code": "That code is incorrect. Check the SMS and try again.",
  "auth/code-expired": "That code has expired. Request a new one.",
  "auth/session-expired": "That code has expired. Request a new one.",
  "auth/network-request-failed": "Network problem. Check your connection and try again.",
  "auth/operation-not-allowed": "SMS to this country isn't allowed yet. In Firebase: Authentication → Settings → SMS region policy → allow the country (and check Sign-in method → Phone is enabled).",
  "auth/billing-not-enabled": "SMS sending needs the Firebase Blaze plan. Use a Firebase test number, or upgrade the project.",
  "auth/unauthorized-domain": "This website's domain isn't authorised in Firebase (Authentication → Settings → Authorized domains).",
};

function firebaseMessage(error: unknown) {
  const code = typeof error === "object" && error && "code" in error ? String((error as { code: unknown }).code) : "";
  // Handled and shown to the user, so warn (console.error would open Next's dev error overlay).
  console.warn("[phone-otp]", code || error);
  return FIREBASE_ERRORS[code] ?? "Something went wrong. Try again in a moment.";
}

export function PhoneCodeForm({ purpose, callbackUrl, defaultPhone = "", firebase }: {
  purpose: Purpose;
  callbackUrl?: string;
  defaultPhone?: string;
  firebase: FirebasePhoneConfig;
}) {
  const login = purpose === "login";
  const [phone, setPhone] = useState(defaultPhone);
  const [sentTo, setSentTo] = useState<string>();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [done, setDone] = useState<string>();
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [, startTransition] = useTransition();
  const [resendAt, setResendAt] = useState(0);
  const [remaining, setRemaining] = useState(0);
  // Until React has hydrated, a click would submit the form natively (GET ?phone=…), so keep it disabled.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const auth = useRef<Auth | null>(null);
  const verifier = useRef<RecaptchaVerifier | null>(null);
  const confirmation = useRef<ConfirmationResult | null>(null);
  const recaptchaBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!resendAt) return;
    const sync = () => setRemaining(Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)));
    sync();
    const timer = window.setInterval(sync, 500);
    return () => window.clearInterval(timer);
  }, [resendAt]);

  useEffect(() => () => { verifier.current?.clear(); verifier.current = null; }, []);

  async function firebaseAuth() {
    if (auth.current) return auth.current;
    const [{ getApps, initializeApp }, { getAuth }] = await Promise.all([import("firebase/app"), import("firebase/auth")]);
    const app = getApps().find((a) => a.name === "phone-otp") ?? initializeApp(firebase, "phone-otp");
    auth.current = getAuth(app);
    auth.current.useDeviceLanguage();
    return auth.current;
  }

  async function sendCode(event?: { preventDefault(): void }) {
    event?.preventDefault();
    setError(undefined);
    const parsed = phoneRequestSchema.safeParse({ phone: sentTo ?? phone });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setSending(true);
    try {
      const instance = await firebaseAuth();
      const { RecaptchaVerifier, signInWithPhoneNumber } = await import("firebase/auth");
      if (!verifier.current && recaptchaBox.current) {
        verifier.current = new RecaptchaVerifier(instance, recaptchaBox.current, { size: "invisible" });
      }
      confirmation.current = await signInWithPhoneNumber(instance, parsed.data.phone, verifier.current!);
      setSentTo(parsed.data.phone);
      setCode("");
      setResendAt(Date.now() + RESEND_SEC * 1000);
    } catch (err) {
      setError(firebaseMessage(err));
      // A used or failed reCAPTCHA can't be reused; build a fresh one next time.
      verifier.current?.clear();
      verifier.current = null;
    } finally {
      setSending(false);
    }
  }

  async function verifyCode(event: { preventDefault(): void }) {
    event.preventDefault();
    if (!confirmation.current || !/^\d{6}$/.test(code)) return setError("Enter the six-digit code from the SMS.");
    setError(undefined);
    setVerifying(true);
    let idToken: string;
    try {
      const result = await confirmation.current.confirm(code);
      idToken = await result.user.getIdToken();
      // The site keeps its own session; don't leave a Firebase session in the browser.
      const { signOut } = await import("firebase/auth");
      await signOut(auth.current!);
    } catch (err) {
      setVerifying(false);
      return setError(firebaseMessage(err));
    }
    startTransition(async () => {
      const result = login ? await loginWithPhoneToken(idToken, callbackUrl) : await linkPhoneWithToken(idToken);
      setVerifying(false);
      if (result?.ok) setDone(result.message ?? "Signed in.");
      else {
        setError(result?.message ?? "Something went wrong. Try again.");
        // The token is single-use; any retry needs a fresh code.
        confirmation.current = null;
        setSentTo(undefined);
        setResendAt(0);
      }
    });
  }

  function changeNumber() {
    confirmation.current = null;
    setSentTo(undefined);
    setCode("");
    setError(undefined);
    setResendAt(0);
  }

  if (done && !login) return <Alert tone="success">{done}</Alert>;

  return (
    <div className="space-y-4">
      {login && !sentTo && <p className="text-sm text-muted">Enter the mobile number you verified in Profile to get a six-digit code by SMS.</p>}
      <form onSubmit={sendCode} method="post" className="space-y-4">
        <Field label="Mobile number" name={`phone-${purpose}`} hint={sentTo ? undefined : "Indian numbers can be entered without +91. Other countries need their country code."}>
          <Input id={`phone-${purpose}`} name="phone" type="tel" autoComplete="tel" inputMode="tel" maxLength={32} placeholder="+91 98765 43210"
            value={sentTo ?? phone} onChange={(event) => setPhone(event.target.value)} readOnly={Boolean(sentTo) || undefined} required />
        </Field>
        {sentTo && <Alert tone="success">Code sent by SMS to {sentTo}.</Alert>}
        {sentTo ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" className="min-h-10 text-sm underline underline-offset-4" onClick={changeNumber}>Change number</button>
            <Button type="submit" variant="outline" disabled={sending || remaining > 0} aria-busy={sending}>
              {sending ? "Sending…" : remaining > 0 ? `Resend in ${remaining}s` : "Resend code"}
            </Button>
          </div>
        ) : (
          <Button type="submit" className="w-full" disabled={!ready || sending} aria-busy={sending}>{!ready ? "Loading…" : sending ? "Sending…" : "Send SMS code"}</Button>
        )}
      </form>
      {sentTo && (
        <form onSubmit={verifyCode} method="post" className="space-y-4">
          <Field label="Six-digit code" name={`phone-code-${purpose}`} hint="Codes expire after a few minutes.">
            <Input id={`phone-code-${purpose}`} name="code" type="text" inputMode="numeric" autoComplete="one-time-code"
              maxLength={6} pattern="[0-9]{6}" autoFocus required value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
          </Field>
          <Button type="submit" className="w-full" disabled={verifying || code.length !== 6} aria-busy={verifying}>
            {verifying ? "Verifying…" : login ? "Verify and sign in" : "Verify mobile number"}
          </Button>
        </form>
      )}
      {error && <Alert tone="error">{error}</Alert>}
      {/* Invisible reCAPTCHA that Firebase requires before sending an SMS. */}
      <div ref={recaptchaBox} />
    </div>
  );
}
