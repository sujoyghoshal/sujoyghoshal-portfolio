"use server";
import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { randomToken, sha256 } from "@/lib/ids";
import { forgotSchema, registerSchema, resetSchema } from "@/lib/validators";
import { rateLimit, RateLimitError } from "@/lib/rate-limit";
import { ipHash } from "@/lib/request";
import { resetPasswordEmail, verifyEmail } from "@/lib/emails";
import { getSettings } from "@/lib/settings";
import { audit } from "@/lib/audit";

export type AuthState = { ok?: boolean; message?: string; errors?: Record<string, string[]> };

const safeCallback = (u: unknown) => {
  const s = typeof u === "string" ? u : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/dashboard";
};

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
  await db.authToken.updateMany({ where: { userId, type, usedAt: null }, data: { usedAt: new Date() } }); // invalidate older ones
  const token = randomToken();
  await db.authToken.create({ data: { userId, type, tokenHash: sha256(token), expiresAt: new Date(Date.now() + ttlMs) } });
  return token;
}

export async function registerAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const { general } = await getSettings();
  if (!general.allowRegistration) return { message: "Registration is currently closed." };
  const parsed = registerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
  const { name, email, password } = parsed.data;
  const rl = await limited(`register:${await ipHash()}`, 5, 3600);
  if (rl) return { message: rl };

  const existing = await db.user.findUnique({ where: { email } });
  const generic: AuthState = { ok: true, message: `If ${email} can be registered, a verification link is on its way. Check your inbox (and spam).` };

  if (existing) {
    // Don't reveal whether the account exists. Re-send verification for unverified password accounts.
    if (!existing.emailVerified && existing.passwordHash) {
      await verifyEmail(email, await issueToken(existing.id, "EMAIL_VERIFY", 24 * 3600_000));
    }
    return generic;
  }

  const user = await db.user.create({
    data: {
      name,
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: env.adminEmails.includes(email) ? "ADMIN" : "CLIENT",
      profile: { create: {} },
    },
  });
  await verifyEmail(email, await issueToken(user.id, "EMAIL_VERIFY", 24 * 3600_000));
  await audit("user.register", "user", user.id, user.id);
  return generic;
}

export async function resendVerificationAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = forgotSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
  const rl = await limited(`resend:${parsed.data.email}`, 3, 3600);
  if (rl) return { message: rl };
  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (user && !user.emailVerified && user.passwordHash) {
    await verifyEmail(user.email, await issueToken(user.id, "EMAIL_VERIFY", 24 * 3600_000));
  }
  return { ok: true, message: "If that account needs verification, a new link has been sent." };
}

/** Consumes a verification token. Called from the /verify-email page. */
export async function consumeVerifyToken(token: string) {
  const row = await db.authToken.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!row || row.type !== "EMAIL_VERIFY" || row.usedAt || row.expiresAt < new Date()) return { ok: false as const };
  await db.$transaction([
    db.authToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    db.user.update({ where: { id: row.userId }, data: { emailVerified: new Date() } }),
    db.inquiry.updateMany({ where: { email: row.user.email, userId: null }, data: { userId: row.userId } }),
  ]);
  await audit("user.verify_email", "user", row.userId, row.userId);
  return { ok: true as const, email: row.user.email };
}

export async function loginAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const rl = await limited(`login-ip:${await ipHash()}`, 30, 15 * 60);
  if (rl) return { message: rl };
  let redirectTo = safeCallback(fd.get("callbackUrl"));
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
  await signIn("google", { redirectTo: safeCallback(fd.get("callbackUrl")) });
}

export async function forgotPasswordAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = forgotSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
  const rl = (await limited(`forgot:${parsed.data.email}`, 3, 3600)) ?? (await limited(`forgot-ip:${await ipHash()}`, 10, 3600));
  if (rl) return { message: rl };
  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (user && !user.disabled) {
    await resetPasswordEmail(user.email, await issueToken(user.id, "PASSWORD_RESET", 3600_000));
    await audit("user.password_reset_requested", "user", user.id, null);
  }
  return { ok: true, message: "If an account exists for that email, a reset link has been sent. It expires in 1 hour." };
}

export async function resetPasswordAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = resetSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
  const row = await db.authToken.findUnique({ where: { tokenHash: sha256(parsed.data.token) } });
  if (!row || row.type !== "PASSWORD_RESET" || row.usedAt || row.expiresAt < new Date()) {
    return { message: "This reset link is invalid or has expired. Request a new one." };
  }
  await db.$transaction([
    db.authToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    // Resetting via an emailed link also proves ownership of the email.
    db.user.update({ where: { id: row.userId }, data: { passwordHash: await bcrypt.hash(parsed.data.password, 12), emailVerified: new Date(), tokenVersion: { increment: 1 } } }),
  ]);
  await audit("user.password_reset", "user", row.userId, row.userId);
  return { ok: true, message: "Password updated. You can now sign in." };
}

export async function logoutAction() {
  await signOut({ redirectTo: "/" });
}
