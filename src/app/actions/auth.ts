"use server";
import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { after } from "next/server";
import { signIn, signOut } from "@/auth";
import { db } from "@/lib/db";
import { emailOtpEnabled, env } from "@/lib/env";
import { safeAuthRedirect } from "@/lib/auth-redirect";
import { deliverEmailLoginCode, reserveEmailLoginCode } from "@/lib/email-login";
import { randomToken, sha256 } from "@/lib/ids";
import { forgotSchema, loginSchema, otpLoginSchema, registerSchema, resetSchema } from "@/lib/validators";
import { rateLimit, RateLimitError } from "@/lib/rate-limit";
import { ipHash } from "@/lib/request";
import { resetPasswordEmail, verifyEmail } from "@/lib/emails";
import { getSettings } from "@/lib/settings";
import { audit } from "@/lib/audit";

export type AuthState = { ok?: boolean; message?: string; email?: string; retryAt?: number; errors?: Record<string, string[]> };

async function limited(key: string, limit: number, windowSec: number): Promise<string | null> {
  try {
    await rateLimit(key, limit, windowSec);
    return null;
  } catch (e) {
    if (e instanceof RateLimitError) return e.message;
    throw e;
  }
}

async function issueToken(userId: string, type: "EMAIL_VERIFY" | "PASSWORD_RESET", ttlMs: number) {
  const token = randomToken();
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${userId} FOR UPDATE`;
    const now = new Date();
    await tx.authToken.updateMany({ where: { userId, type, usedAt: null }, data: { usedAt: now } });
    await tx.authToken.create({ data: { userId, type, tokenHash: sha256(token), expiresAt: new Date(now.getTime() + ttlMs) } });
  });
  return token;
}

export async function registerAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const { general } = await getSettings();
  if (!general.allowRegistration) return { message: "Registration is currently closed." };
  const parsed = registerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
  const { name, email, password, phone } = parsed.data;
  const rl = await limited(`register:${await ipHash()}`, 5, 3600);
  if (rl) return { message: rl };

  const generic: AuthState = { ok: true, message: `If ${email} can be registered, a verification link is on its way. Check your inbox (and spam).` };
  const addressLimit = await limited(`registration-address:${email}`, 3, 3600);
  if (addressLimit) return generic;
  const passwordHash = await bcrypt.hash(password, 12);
  const { user, created } = await db.$transaction(async (tx) => {
    const inserted = await tx.user.createMany({ data: { name, email, passwordHash }, skipDuplicates: true });
    const user = await tx.user.findUniqueOrThrow({ where: { email }, select: { id: true, disabled: true, emailVerified: true, passwordHash: true } });
    if (inserted.count) await tx.profile.create({ data: { userId: user.id, phone } });
    return { user, created: Boolean(inserted.count) };
  });
  after(async () => {
    if (created) await audit("user.register", "user", user.id, user.id);
    if (!user.disabled && !user.emailVerified && user.passwordHash) {
      await verifyEmail(email, await issueToken(user.id, "EMAIL_VERIFY", 24 * 3600_000));
    }
  });
  return generic;
}

export async function resendVerificationAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = forgotSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
  const rl = await limited(`resend-ip:${await ipHash()}`, 12, 3600) ?? await limited(`resend:${parsed.data.email}`, 3, 3600);
  if (rl) return { message: rl };
  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  after(async () => {
    if (user && !user.disabled && !user.emailVerified && user.passwordHash) {
      await verifyEmail(user.email, await issueToken(user.id, "EMAIL_VERIFY", 24 * 3600_000));
    }
  });
  return { ok: true, message: "If that account needs verification, a new link has been sent." };
}

export async function verifyEmailAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const token = fd.get("token");
  const password = fd.get("password");
  const invalid = { message: "This verification link is invalid or has expired." };
  if (typeof token !== "string" || token.length < 20 || token.length > 200 || typeof password !== "string" || password.length > 128) return invalid;
  const limit = await limited(`verify-link-ip:${await ipHash()}`, 30, 900) ?? await limited(`verify-link:${sha256(token)}`, 10, 3600);
  if (limit) return { message: limit };
  const row = await db.authToken.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!row || row.type !== "EMAIL_VERIFY" || row.usedAt || row.expiresAt <= new Date() || row.user.disabled || !row.user.passwordHash) return invalid;
  if (!(await bcrypt.compare(password, row.user.passwordHash))) return { message: "Enter the password you chose when creating the account." };
  const verified = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${row.userId} FOR UPDATE`;
    const user = await tx.user.findUnique({ where: { id: row.userId }, select: { disabled: true, passwordHash: true } });
    if (!user || user.disabled || user.passwordHash !== row.user.passwordHash) return false;
    const now = new Date();
    const claimed = await tx.authToken.updateMany({ where: { id: row.id, usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } });
    if (!claimed.count) return false;
    await tx.user.updateMany({ where: { id: row.userId, emailVerified: null }, data: { emailVerified: now, role: env.adminEmails.includes(row.user.email) ? "ADMIN" : undefined } });
    await tx.inquiry.updateMany({ where: { email: row.user.email, userId: null }, data: { userId: row.userId } });
    return true;
  });
  if (!verified) return invalid;
  await audit("user.verify_email", "user", row.userId, row.userId);
  return { ok: true, message: "Email verified. You can now sign in." };
}

export async function loginAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { message: "Invalid email or password." };
  const { email, password } = parsed.data;
  let redirectTo = safeAuthRedirect(fd.get("callbackUrl"));
  if (redirectTo === "/dashboard") {
    const role = (await db.user.findUnique({ where: { email }, select: { role: true } }))?.role;
    if (role === "ADMIN") redirectTo = "/admin";
  }
  try {
    await signIn("credentials", { email, password, redirectTo });
    return { ok: true };
  } catch (e) {
    if (e instanceof AuthError) {
      const code = (e as AuthError & { code?: string }).code;
      if (code === "email_not_verified") return { message: "Please verify your email first — check your inbox, or resend the link below.", errors: { unverified: ["1"] } };
      if (code === "rate_limited") return { message: "Too many attempts. Please wait 15 minutes and try again." };
      return { message: "Invalid email or password." };
    }
    throw e; // NEXT_REDIRECT on success
  }
}

export async function googleSignInAction(fd: FormData) {
  await signIn("google", { redirectTo: safeAuthRedirect(fd.get("callbackUrl")) });
}

export async function githubSignInAction(fd: FormData) {
  await signIn("github", { redirectTo: safeAuthRedirect(fd.get("callbackUrl")) });
}

export async function linkedinSignInAction(fd: FormData) {
  await signIn("linkedin", { redirectTo: safeAuthRedirect(fd.get("callbackUrl")) });
}

export async function requestEmailLoginCodeAction(_: AuthState, fd: FormData): Promise<AuthState> {
  if (!emailOtpEnabled) return { message: "Email code sign-in is unavailable. Use Google or your password." };
  const parsed = forgotSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
  const { email } = parsed.data;
  const response = { ok: true, email, retryAt: Date.now() + 60_000, message: "If this address has an eligible account, a sign-in code will arrive shortly." };
  const limit = await limited(`otp-send-ip:${await ipHash()}`, 15, 3600) ?? await limited(`otp-send-address:${email}`, 5, 3600);
  if (limit) return response;
  const challenge = await reserveEmailLoginCode(email);
  if (challenge) {
    after(async () => {
      try {
        await deliverEmailLoginCode(email, challenge);
        await db.emailLoginCode.deleteMany({ where: { expiresAt: { lt: new Date(Date.now() - 24 * 3600_000) } } });
      } catch {
        console.error("[auth] Email sign-in delivery could not be completed.");
      }
    });
  }
  return response;
}

export async function loginWithEmailCodeAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = otpLoginSchema.safeParse(Object.fromEntries(fd));
  if (!emailOtpEnabled || !parsed.success) return { message: "Enter the six-digit code from your inbox." };
  try {
    await signIn("email-otp", { ...parsed.data, redirectTo: safeAuthRedirect(fd.get("callbackUrl")) });
    return { ok: true };
  } catch (error) {
    if (error instanceof AuthError) {
      const code = (error as AuthError & { code?: string }).code;
      return { message: code === "rate_limited" ? "Too many attempts. Try again later." : "The code is invalid or expired. You can request a new code." };
    }
    throw error;
  }
}

export async function forgotPasswordAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = forgotSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
  const rl = (await limited(`forgot:${parsed.data.email}`, 3, 3600)) ?? (await limited(`forgot-ip:${await ipHash()}`, 10, 3600));
  if (rl) return { message: rl };
  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  after(async () => {
    if (user && !user.disabled) {
      await resetPasswordEmail(user.email, await issueToken(user.id, "PASSWORD_RESET", 3600_000));
      await audit("user.password_reset_requested", "user", user.id, null);
    }
  });
  return { ok: true, message: "If an account exists for that email, a reset link has been sent. It expires in 1 hour." };
}

export async function resetPasswordAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = resetSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
  const row = await db.authToken.findUnique({ where: { tokenHash: sha256(parsed.data.token) } });
  if (!row || row.type !== "PASSWORD_RESET" || row.usedAt || row.expiresAt < new Date()) {
    return { message: "This reset link is invalid or has expired. Request a new one." };
  }
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const reset = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${row.userId} FOR UPDATE`;
    const user = await tx.user.findUnique({ where: { id: row.userId }, select: { disabled: true, email: true, emailVerified: true } });
    if (!user || user.disabled) return false;
    const now = new Date();
    const claimed = await tx.authToken.updateMany({ where: { id: row.id, usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } });
    if (!claimed.count) return false;
    await tx.user.update({ where: { id: row.userId }, data: {
      passwordHash, emailVerified: user.emailVerified ?? now, tokenVersion: { increment: 1 },
      role: !user.emailVerified && env.adminEmails.includes(user.email) ? "ADMIN" : undefined,
    } });
    await tx.authToken.updateMany({ where: { userId: row.userId, usedAt: null }, data: { usedAt: now } });
    return true;
  });
  if (!reset) return { message: "This reset link is invalid or has expired. Request a new one." };
  await audit("user.password_reset", "user", row.userId, row.userId);
  return { ok: true, message: "Password updated. You can now sign in." };
}

export async function logoutAction() {
  await signOut({ redirectTo: "/" });
}
