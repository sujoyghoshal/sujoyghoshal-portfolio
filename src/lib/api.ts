import "server-only";
import { NextResponse } from "next/server";
import { AuthzError } from "./rbac";
import { RateLimitError } from "./rate-limit";

/** CSRF defence for JSON route handlers: require same-origin Origin/Referer. */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin") ?? req.headers.get("referer");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) throw new AuthzError("Bad origin");
  if (new URL(origin).host !== host) throw new AuthzError("Bad origin");
}

export function jsonError(e: unknown) {
  if (e instanceof AuthzError) return NextResponse.json({ error: e.message }, { status: e.message === "Forbidden" || e.message === "Bad origin" ? 403 : 401 });
  if (e instanceof RateLimitError) return NextResponse.json({ error: e.message }, { status: 429 });
  if (e instanceof PaymentError) return NextResponse.json({ error: e.message }, { status: 400 });
  console.error("[api]", e);
  return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
}

export class PaymentError extends Error {}
