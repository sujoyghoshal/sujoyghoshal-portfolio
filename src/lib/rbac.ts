import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "./db";

export class AuthzError extends Error {}

/** Loads the current user fresh from the DB (role / disabled changes take effect immediately). */
export async function currentUser() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, image: true, role: true, disabled: true, emailVerified: true, tokenVersion: true, createdAt: true },
  });
  if (!user || user.disabled || user.tokenVersion !== (session.user.tv ?? 0)) return null;
  return user;
}

/** For pages: redirect when unauthorized. */
export async function requireUserPage(next = "/dashboard") {
  const user = await currentUser();
  if (!user) redirect(`/login?callbackUrl=${encodeURIComponent(next)}`);
  return user;
}

export async function requireAdminPage() {
  const user = await currentUser();
  if (!user) redirect("/login?callbackUrl=/admin");
  if (user.role !== "ADMIN") redirect("/dashboard");
  return user;
}

/** For server actions / route handlers: throw when unauthorized. */
export async function requireUser() {
  const user = await currentUser();
  if (!user) throw new AuthzError("Please sign in.");
  return user;
}

export async function requireAdmin() {
  const user = await currentUser();
  if (!user || user.role !== "ADMIN") throw new AuthzError("Forbidden");
  return user;
}
