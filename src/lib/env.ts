import "server-only";

/** Server-side feature detection. Secrets never leave the server. */
export const env = {
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  adminEmails: (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  get adminNotifyEmail() {
    return process.env.ADMIN_NOTIFY_EMAIL || this.adminEmails[0] || "";
  },
  ipSalt: process.env.IP_HASH_SALT || process.env.AUTH_SECRET || "dev-salt",
  isProd: process.env.NODE_ENV === "production",
};

export const integrations = {
  google: Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET),
  github: Boolean(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET),
  linkedin: Boolean(process.env.AUTH_LINKEDIN_ID && process.env.AUTH_LINKEDIN_SECRET),
  resend: Boolean(process.env.RESEND_API_KEY),
  smtp: Boolean(process.env.SMTP_HOST),
  cloudinary: Boolean(
    process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET,
  ),
  razorpay: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
  razorpayWebhook: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
  stripe: Boolean(process.env.STRIPE_SECRET_KEY),
  stripeWebhook: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
};

export const preferSmtp = process.env.EMAIL_TRANSPORT === "smtp";

export const emailOtpEnabled = Boolean(
  (process.env.AUTH_OTP_SECRET?.length ?? 0) >= 32 &&
  (process.env.EMAIL_FROM || "").trim() &&
  (preferSmtp ? integrations.smtp : integrations.resend || integrations.smtp),
);

const firebaseProjectId = process.env.FIREBASE_PROJECT_ID?.trim() ?? "";
const firebaseApiKey = process.env.FIREBASE_API_KEY?.trim() ?? "";

/**
 * Firebase Phone Auth. These values are the public web-app config from the Firebase console
 * (not secrets); they are read at runtime and passed to the phone form, so no rebuild is needed.
 * The browser sends the SMS through Firebase; the server only trusts Google-signed ID tokens.
 */
/** Set MOBILE_LOGIN_ENABLED="false" to hide mobile login everywhere while keeping the Firebase setup. */
const mobileLoginEnabled = process.env.MOBILE_LOGIN_ENABLED?.trim().toLowerCase() !== "false";

export const firebasePhoneConfig = mobileLoginEnabled && /^[a-z0-9-]{4,40}$/.test(firebaseProjectId) && /^AIza[\w-]{20,}$/.test(firebaseApiKey)
  ? {
      apiKey: firebaseApiKey,
      projectId: firebaseProjectId,
      authDomain: process.env.FIREBASE_AUTH_DOMAIN?.trim() || `${firebaseProjectId}.firebaseapp.com`,
      appId: process.env.FIREBASE_APP_ID?.trim() || undefined,
    }
  : null;

export type FirebasePhoneConfig = NonNullable<typeof firebasePhoneConfig>;
