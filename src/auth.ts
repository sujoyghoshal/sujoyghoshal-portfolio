import NextAuth, { CredentialsSignin } from "next-auth";
import Google from "next-auth/providers/google";
import GitHub from "next-auth/providers/github";
import LinkedIn from "next-auth/providers/linkedin";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { authConfig } from "./auth.config";
import { firebaseTokenSchema, loginSchema, otpLoginSchema } from "@/lib/validators";
import { rateLimit, RateLimitError } from "@/lib/rate-limit";
import { emailOtpEnabled, env, firebasePhoneConfig, integrations } from "@/lib/env";
import { ipHash } from "@/lib/request";
import { consumeEmailLoginCode } from "@/lib/email-login";
import { limitPhoneCheck, verifyFirebasePhoneToken } from "@/lib/phone-login";
import { getSettings } from "@/lib/settings";

class EmailNotVerified extends CredentialsSignin {
  code = "email_not_verified";
}
class TooManyAttempts extends CredentialsSignin {
  code = "rate_limited";
}
class PhoneNotLinked extends CredentialsSignin {
  code = "phone_not_linked";
}

const isAdminEmail = (email?: string | null) => !!email && env.adminEmails.includes(email.toLowerCase());

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(db),
  providers: [
    ...(integrations.google
      ? [
          Google({
            // Google verifies email ownership; see linkAccount event for the takeover safeguard.
            allowDangerousEmailAccountLinking: true,
          }),
        ]
      : []),
    ...(integrations.github
      ? [
          GitHub({
            // Linking by email is only safe because we accept GitHub's primary email ONLY when GitHub has verified it.
            allowDangerousEmailAccountLinking: true,
            userinfo: {
              url: "https://api.github.com/user",
              async request({ tokens }: { tokens: { access_token?: string } }) {
                const headers = { Authorization: `Bearer ${tokens.access_token}`, "User-Agent": "authjs", Accept: "application/vnd.github+json" };
                const profile = await fetch("https://api.github.com/user", { headers }).then((r) => r.json());
                const emails = await fetch("https://api.github.com/user/emails", { headers }).then((r) => (r.ok ? r.json() : []));
                const primary = Array.isArray(emails)
                  ? (emails as { email: string; primary: boolean; verified: boolean }[]).find((e) => e.primary && e.verified)
                  : undefined;
                return { ...profile, email: primary?.email ?? null, email_verified: Boolean(primary) };
              },
            },
          }),
        ]
      : []),
    ...(integrations.linkedin
      ? [
          // OpenID Connect; LinkedIn's ID token carries email_verified, checked in the signIn callback.
          LinkedIn({ allowDangerousEmailAccountLinking: true }),
        ]
      : []),
    ...(emailOtpEnabled ? [Credentials({
      id: "email-otp",
      name: "Email code",
      credentials: { email: {}, code: {} },
      async authorize(raw) {
        const parsed = otpLoginSchema.safeParse(raw);
        if (!parsed.success) return null;
        try {
          await rateLimit(`otp-verify-ip:${await ipHash()}`, 30, 900);
          await rateLimit(`otp-verify-address:${parsed.data.email}`, 15, 3600);
        } catch (error) {
          if (error instanceof RateLimitError) throw new TooManyAttempts();
          throw error;
        }
        return consumeEmailLoginCode(parsed.data.email, parsed.data.code);
      },
    })] : []),
    ...(firebasePhoneConfig ? [Credentials({
      id: "phone-otp",
      name: "Mobile number",
      credentials: { idToken: {} },
      async authorize(raw) {
        const parsed = firebaseTokenSchema.safeParse(raw?.idToken);
        if (!parsed.success) return null;
        try {
          await limitPhoneCheck();
        } catch (error) {
          if (error instanceof RateLimitError) throw new TooManyAttempts();
          throw error;
        }
        // Firebase confirmed the SMS code in the browser; trust only Google's signed token.
        const phone = await verifyFirebasePhoneToken(parsed.data);
        if (!phone) return null;
        const account = await db.user.findUnique({
          where: { verifiedPhone: phone },
          select: { id: true, email: true, name: true, image: true, role: true, disabled: true, emailVerified: true },
        });
        if (!account?.emailVerified || account.disabled) throw new PhoneNotLinked();
        return { id: account.id, email: account.email, name: account.name, image: account.image, role: account.role };
      },
    })] : []),
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;
        try {
          await rateLimit(`login-ip:${await ipHash()}`, 30, 900);
          await rateLimit(`login:${email}`, 8, 15 * 60);
        } catch (e) {
          if (e instanceof RateLimitError) throw new TooManyAttempts();
          throw e;
        }
        const user = await db.user.findUnique({ where: { email } });
        // Constant-ish time: always run a bcrypt compare.
        const ok = await bcrypt.compare(password, user?.passwordHash ?? "$2b$12$ZmlcxxWm53hW9BW1.DvZyOMaZyp/29V1UdQBws2beLI2XpVq1.5ce");
        if (!user || !user.passwordHash || !ok || user.disabled) return null;
        if (!user.emailVerified) throw new EmailNotVerified();
        return { id: user.id, email: user.email, name: user.name, image: user.image, role: user.role };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account, profile }) {
      if (!user?.email) return false;
      const existing = await db.user.findUnique({ where: { email: user.email.toLowerCase() }, select: { disabled: true } });
      if (account?.provider === "google" || account?.provider === "github" || account?.provider === "linkedin") {
        if (profile?.email_verified !== true) return false;
        if (!existing && !(await getSettings()).general.allowRegistration) return false;
      }
      return !existing?.disabled;
    },
    async jwt({ token, user }) {
      if (user) {
        const dbUser = await db.user.findUnique({ where: { id: user.id as string }, select: { id: true, role: true, tokenVersion: true } });
        token.id = dbUser?.id ?? (user.id as string);
        token.role = dbUser?.role ?? "CLIENT";
        token.tv = dbUser?.tokenVersion ?? 0;
      }
      return token;
    },
  },
  events: {
    async signIn({ user }) {
      // Both paths guarantee a verified email (Google, or credentials which require verification),
      // so it's safe to attach earlier guest inquiries sent from this address.
      if (user.id && user.email) {
        await db.inquiry.updateMany({ where: { email: user.email.toLowerCase(), userId: null }, data: { userId: user.id } });
      }
    },
    async createUser({ user }) {
      if (user.id && isAdminEmail(user.email)) {
        await db.user.update({ where: { id: user.id }, data: { role: "ADMIN" } });
      }
    },
    async linkAccount({ user, account }) {
      if (!["google", "github", "linkedin"].includes(account.provider) || !user.id) return;
      const current = await db.user.findUnique({ where: { id: user.id }, select: { emailVerified: true } });
      // If a password account existed with an UNVERIFIED email, someone else may have created it.
      // Google / GitHub / LinkedIn (verified email only) prove ownership, so we verify the email and drop the untrusted password.
      if (!current?.emailVerified) {
        await db.user.update({ where: { id: user.id }, data: { emailVerified: new Date(), passwordHash: null } });
      }
    },
  },
});
