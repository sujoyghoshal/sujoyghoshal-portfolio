import "server-only";
import { headers } from "next/headers";
import { createHmac } from "node:crypto";
import { env } from "./env";

export async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "unknown").trim();
}

/** We never store raw IPs — only a salted HMAC. */
export function hashIp(ip: string) {
  return createHmac("sha256", env.ipSalt).update(ip).digest("hex").slice(0, 32);
}

export async function ipHash() {
  return hashIp(await clientIp());
}
