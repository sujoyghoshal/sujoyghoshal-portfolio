import "server-only";
import { createRemoteJWKSet, decodeJwt, jwtVerify } from "jose";
import { firebasePhoneConfig } from "./env";
import { sha256 } from "./ids";
import { rateLimit, RateLimitError } from "./rate-limit";
import { ipHash } from "./request";

/** Google's public keys for Firebase Auth ID tokens (cached and rotated by jose). */
const firebaseKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

/** The SMS code must have been confirmed in the browser within this window. */
const MAX_SIGN_IN_AGE_SEC = 5 * 60;
const E164 = /^\+[1-9]\d{7,14}$/;

export async function limitPhoneCheck() {
  await rateLimit(`phone-check-ip:${await ipHash()}`, 20, 900);
}

/**
 * Verifies a Firebase ID token produced by a fresh phone (SMS) sign-in and returns the
 * verified E.164 number, or null. Each token is accepted only once.
 */
export async function verifyFirebasePhoneToken(idToken: string): Promise<string | null> {
  if (!firebasePhoneConfig) return null;
  const { projectId } = firebasePhoneConfig;
  try {
    const { payload } = await jwtVerify(idToken, firebaseKeys, {
      algorithms: ["RS256"],
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
      maxTokenAge: "1h",
      clockTolerance: 30,
    });
    const now = Math.floor(Date.now() / 1000);
    const authTime = payload.auth_time;
    const provider = (payload.firebase as { sign_in_provider?: unknown } | undefined)?.sign_in_provider;
    const phone = payload.phone_number;
    if (!payload.sub || typeof authTime !== "number" || authTime > now + 30 || now - authTime > MAX_SIGN_IN_AGE_SEC) return null;
    if (provider !== "phone" || typeof phone !== "string" || !E164.test(phone)) return null;
    // Single use: a second submission of the same token hits the limit.
    await rateLimit(`firebase-phone-token:${sha256(idToken)}`, 1, 3600);
    return phone;
  } catch (error) {
    if (!(error instanceof RateLimitError) && !(error instanceof Error && error.name.startsWith("JW"))) {
      console.error("[auth] Firebase token check failed:", error instanceof Error ? error.message : error);
    }
    return null;
  }
}

/** Reads the phone number WITHOUT verifying the token: only for choosing a post-login redirect. */
export function unverifiedPhoneFromToken(idToken: string) {
  try {
    const phone = decodeJwt(idToken).phone_number;
    return typeof phone === "string" && E164.test(phone) ? phone : null;
  } catch {
    return null;
  }
}
