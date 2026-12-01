import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { ipHash } from "./request";

export async function audit(
  action: string,
  entity: string,
  entityId?: string | null,
  actorId?: string | null,
  meta?: Prisma.InputJsonValue,
) {
  try {
    await db.activityLog.create({
      data: { action, entity, entityId: entityId ?? null, actorId: actorId ?? null, meta, ipHash: await ipHash().catch(() => null) },
    });
  } catch (e) {
    console.error("[audit] failed", e);
  }
}
