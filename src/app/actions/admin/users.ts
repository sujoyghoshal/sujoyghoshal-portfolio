"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import type { ActionState } from "@/components/dashboard/action-form";

const schema = z.object({
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(20).optional(),
  company: z.string().trim().max(120).optional(),
  country: z.string().trim().max(60).optional(),
  address: z.string().trim().max(300).optional(),
  gstin: z.string().trim().max(20).optional(),
  role: z.enum(["ADMIN", "CLIENT"]),
  disabled: z.string().optional(),
});

export async function updateClient(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { message: "Please check the form." };
  const { name, role, disabled, ...profile } = parsed.data;
  if (id === admin.id && (role !== "ADMIN" || disabled === "on")) return { message: "You can't demote or disable your own account." };
  const clean = Object.fromEntries(Object.entries(profile).map(([k, v]) => [k, v || null]));
  const prev = await db.user.findUniqueOrThrow({ where: { id }, select: { role: true, disabled: true } });
  await db.user.update({
    where: { id },
    data: {
      name,
      role,
      disabled: disabled === "on",
      // Role or access changes invalidate existing sessions immediately.
      ...(prev.role !== role || prev.disabled !== (disabled === "on") ? { tokenVersion: { increment: 1 } } : {}),
      profile: { upsert: { create: clean, update: clean } },
    },
  });
  await audit("user.update", "user", id, admin.id, { role, disabled: disabled === "on" });
  revalidatePath(`/admin/clients/${id}`);
  return { ok: true, message: "Client updated." };
}
