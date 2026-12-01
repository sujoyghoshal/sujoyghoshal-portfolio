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
