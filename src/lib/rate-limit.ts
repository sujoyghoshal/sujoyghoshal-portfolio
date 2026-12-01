import "server-only";
import { db } from "./db";

export class RateLimitError extends Error {
  constructor(public retryAfterSec: number) {
    super(`Too many requests. Please try again in ${Math.ceil(retryAfterSec / 60)} minute(s).`);
  }
}

/**
 * Fixed-window rate limiter backed by Postgres so it works across serverless instances.
 * Throws RateLimitError when the limit is exceeded.
 */
export async function rateLimit(key: string, limit: number, windowSec: number) {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + windowSec * 1000);
  const rows = await db.$queryRaw<{ count: number; expiresAt: Date }[]>`
    INSERT INTO "rate_limits" ("key", "count", "expiresAt")
    VALUES (${key}, 1, ${expiresAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "rate_limits"."expiresAt" < ${now} THEN 1 ELSE "rate_limits"."count" + 1 END,
      "expiresAt" = CASE WHEN "rate_limits"."expiresAt" < ${now} THEN ${expiresAt} ELSE "rate_limits"."expiresAt" END
    RETURNING "count", "expiresAt"`;
  const row = rows[0];
  if (row && row.count > limit) {
    throw new RateLimitError(Math.max(1, (new Date(row.expiresAt).getTime() - now.getTime()) / 1000));
  }
  // Opportunistic cleanup (~1% of calls).
  if (Math.random() < 0.01) await db.rateLimit.deleteMany({ where: { expiresAt: { lt: now } } }).catch(() => {});
}
