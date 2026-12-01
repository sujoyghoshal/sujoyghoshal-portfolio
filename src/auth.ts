import NextAuth, { CredentialsSignin } from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { authConfig } from "./auth.config";
import { loginSchema } from "@/lib/validators";
import { rateLimit, RateLimitError } from "@/lib/rate-limit";
import { env } from "@/lib/env";

class EmailNotVerified extends CredentialsSignin {
  code = "email_not_verified";
}
class TooManyAttempts extends CredentialsSignin {
  code = "rate_limited";
}

const isAdminEmail = (email?: string | null) => !!email && env.adminEmails.includes(email.toLowerCase());

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(db),
  providers: [
    ...(process.env.AUTH_GOOGLE_ID
      ? [
          Google({
            // Google verifies email ownership; see linkAccount event for the takeover safeguard.
            allowDangerousEmailAccountLinking: true,
          }),
        ]
      : []),
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;
        try {
          await rateLimit(`login:${email}`, 8, 15 * 60);
        } catch (e) {
          if (e instanceof RateLimitError) throw new TooManyAttempts();
          throw e;
        }
        const user = await db.user.findUnique({ where: { email } });
        // Constant-ish time: always run a bcrypt compare.
        const ok = await bcrypt.compare(password, user?.passwordHash ?? "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva");
        if (!user || !user.passwordHash || !ok || user.disabled) return null;
        if (!user.emailVerified) throw new EmailNotVerified();
        return { id: user.id, email: user.email, name: user.name, image: user.image, role: user.role };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user }) {
      if (!user?.email) return false;
      const existing = await db.user.findUnique({ where: { email: user.email.toLowerCase() }, select: { disabled: true } });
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
      if (account.provider !== "google" || !user.id) return;
      const current = await db.user.findUnique({ where: { id: user.id }, select: { emailVerified: true } });
      // If a password account existed with an UNVERIFIED email, someone else may have created it.
      // Google proves ownership, so we verify the email and drop the untrusted password.
      if (!current?.emailVerified) {
        await db.user.update({ where: { id: user.id }, data: { emailVerified: new Date(), passwordHash: null } });
      }
    },
  },
});
