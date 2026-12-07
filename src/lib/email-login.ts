import "server-only";
import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import type { EmailLoginCode } from "@prisma/client";
import { db } from "./db";
import { emailOtpEnabled, env } from "./env";
import { loginCodeEmail } from "./emails";
import { rateLimit, RateLimitError } from "./rate-limit";

const TTL_MS = 5 * 60_000;
const RESEND_MS = 60_000;
const MAX_ATTEMPTS = 5;

function digest(email: string, id: string, code: string) {
  return createHmac("sha256", process.env.AUTH_OTP_SECRET!).update(JSON.stringify(["email-login", email, id, code])).digest("hex");
}

export async function reserveEmailLoginCode(email: string) {
  if (!emailOtpEnabled) return null;
  const now = new Date();
  const id = randomUUID();
  const code = randomInt(1_000_000).toString().padStart(6, "0");
  const affected = await db.$executeRaw`
    INSERT INTO "email_login_codes" ("email", "id", "digest", "sentAt", "expiresAt")
    VALUES (${email}, ${id}, ${digest(email, id, code)}, ${now}, ${new Date(now.getTime() + TTL_MS)})
    ON CONFLICT ("email") DO UPDATE SET
      "id" = EXCLUDED."id", "digest" = EXCLUDED."digest", "sentAt" = EXCLUDED."sentAt",
      "expiresAt" = EXCLUDED."expiresAt", "attempts" = 0, "usedAt" = NULL
    WHERE "email_login_codes"."sentAt" <= ${new Date(now.getTime() - RESEND_MS)}`;
  return affected ? { id, code } : null;
}

export async function deliverEmailLoginCode(email: string, challenge: { id: string; code: string }) {
  const [user, pending] = await Promise.all([
    db.user.findUnique({ where: { email }, select: { disabled: true } }),
    db.emailLoginCode.findUnique({ where: { id: challenge.id }, select: { expiresAt: true, usedAt: true } }),
  ]);
  if (!user || user.disabled || !pending || pending.usedAt || pending.expiresAt <= new Date()) return;
  try {
    await rateLimit("email-login-delivery", 80, 24 * 60 * 60);
  } catch (error) {
    if (error instanceof RateLimitError) return;
    throw error;
  }
  if (!(await loginCodeEmail(email, challenge.code))) {
    await db.emailLoginCode.updateMany({ where: { id: challenge.id, usedAt: null }, data: { usedAt: new Date() } });
  }
}

export async function consumeEmailLoginCode(email: string, code: string) {
  if (!emailOtpEnabled) return null;
  return db.$transaction(async (tx) => {
    // Serialize verification, attempt counting and resends for this address.
    const [challenge] = await tx.$queryRaw<EmailLoginCode[]>`
      SELECT * FROM "email_login_codes" WHERE "email" = ${email} FOR UPDATE`;
    const now = new Date();
    if (!challenge || challenge.usedAt || challenge.expiresAt <= now || challenge.attempts >= MAX_ATTEMPTS) return null;

    const matches = timingSafeEqual(Buffer.from(challenge.digest, "hex"), Buffer.from(digest(email, challenge.id, code), "hex"));
    if (!matches) {
      await tx.emailLoginCode.update({ where: { email }, data: { attempts: { increment: 1 } } });
      return null;
    }

    await tx.emailLoginCode.update({ where: { email }, data: { usedAt: now } });
    const user = await tx.user.findUnique({ where: { email } });
    if (!user || user.disabled) return null;
    if (!user.emailVerified) {
      // An unverified password may have been set by someone who does not own the inbox.
      const role = env.adminEmails.includes(email) ? "ADMIN" : user.role;
      const verified = await tx.user.updateMany({ where: { id: user.id, emailVerified: null }, data: { emailVerified: now, passwordHash: null, role } });
      if (verified.count) user.role = role;
    }
    return { id: user.id, email: user.email, name: user.name, image: user.image, role: user.role };
  });
}
