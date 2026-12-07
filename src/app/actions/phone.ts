"use server";

import { Prisma } from "@prisma/client";
import { AuthError } from "next-auth";
import { revalidatePath } from "next/cache";
import { signIn, signOut } from "@/auth";
import { safeAuthRedirect } from "@/lib/auth-redirect";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { firebasePhoneConfig } from "@/lib/env";
import { limitPhoneCheck, unverifiedPhoneFromToken, verifyFirebasePhoneToken } from "@/lib/phone-login";
import { currentUser } from "@/lib/rbac";
import { rateLimit, RateLimitError } from "@/lib/rate-limit";
import { firebaseTokenSchema } from "@/lib/validators";

export type PhoneResult = { ok?: boolean; message?: string };

const unavailable = { message: "Mobile sign-in is unavailable. Use another sign-in method." };
const failed = { message: "We couldn't confirm that code. Request a new code and try again." };

/** Called by the phone form after Firebase confirmed the SMS code in the browser. */
export async function loginWithPhoneToken(idToken: string, callbackUrl?: string): Promise<PhoneResult> {
  if (!firebasePhoneConfig) return unavailable;
  const parsed = firebaseTokenSchema.safeParse(idToken);
  if (!parsed.success) return failed;

  let redirectTo = safeAuthRedirect(callbackUrl);
  const hintedPhone = unverifiedPhoneFromToken(parsed.data);
  if (redirectTo === "/dashboard" && hintedPhone) {
    const user = await db.user.findUnique({ where: { verifiedPhone: hintedPhone }, select: { role: true } });
    if (user?.role === "ADMIN") redirectTo = "/admin";
  }
  try {
    await signIn("phone-otp", { idToken: parsed.data, redirectTo });
    return { ok: true };
  } catch (error) {
    if (!(error instanceof AuthError)) throw error; // includes the success redirect
    if ("code" in error && error.code === "rate_limited") return { message: "Too many attempts. Try again later." };
    if ("code" in error && error.code === "phone_not_linked") {
      return { message: "This mobile number isn't linked to an account yet. Sign in with email or Google, then add it under Dashboard → Profile." };
    }
    return failed;
  }
}

/** Links (or replaces) the signed-in user's sign-in number after Firebase confirmed the SMS code. */
export async function linkPhoneWithToken(idToken: string): Promise<PhoneResult> {
  if (!firebasePhoneConfig) return unavailable;
  const user = await currentUser();
  if (!user?.emailVerified) return { message: "Sign in and verify your email before linking a mobile number." };
  const parsed = firebaseTokenSchema.safeParse(idToken);
  if (!parsed.success) return failed;

  let replaced: boolean;
  try {
    await rateLimit(`phone-link:${user.id}`, 10, 3600);
    await limitPhoneCheck();
    const phone = await verifyFirebasePhoneToken(parsed.data);
    if (!phone) return failed;

    const account = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { verifiedPhone: true } });
    if (account.verifiedPhone === phone) return { ok: true, message: "This number is already verified for your account." };
    const owner = await db.user.findUnique({ where: { verifiedPhone: phone }, select: { id: true } });
    if (owner) return { message: "This number is linked to another account." };

    replaced = Boolean(account.verifiedPhone);
    const updated = await db.user.updateMany({
      where: { id: user.id, disabled: false, tokenVersion: user.tokenVersion, verifiedPhone: account.verifiedPhone },
      // Replacing a sign-in number signs out other sessions.
      data: { verifiedPhone: phone, tokenVersion: replaced ? { increment: 1 } : undefined },
    });
    if (updated.count !== 1) return { message: "Your account changed. Sign in again and retry." };
  } catch (error) {
    if (error instanceof RateLimitError) return { message: error.message };
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { message: "This number is linked to another account." };
    }
    throw error;
  }
  await audit("user.phone_verified", "user", user.id, user.id);
  revalidatePath("/dashboard/profile");
  if (replaced) await signOut({ redirectTo: "/login?method=phone" });
  return { ok: true, message: "Mobile number verified. You can now sign in with it." };
}

export async function removePhoneLink(): Promise<void> {
  const user = await currentUser();
  if (!user) return;
  const removed = await db.user.updateMany({ where: { id: user.id, verifiedPhone: { not: null } }, data: { verifiedPhone: null } });
  if (removed.count) await audit("user.phone_removed", "user", user.id, user.id);
  revalidatePath("/dashboard/profile");
}
