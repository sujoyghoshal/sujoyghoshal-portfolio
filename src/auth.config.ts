import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe Auth.js config (no Prisma / bcrypt) — used by middleware for fast redirects.
 * Real authorization is always re-checked on the server against the database (see lib/rbac.ts).
 */
export const authConfig = {
  pages: { signIn: "/login", error: "/login", verifyRequest: "/verify-email" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = (user as { role?: "ADMIN" | "CLIENT" }).role ?? "CLIENT";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = (token.role as "ADMIN" | "CLIENT") ?? "CLIENT";
        session.user.tv = (token.tv as number) ?? 0;
      }
      return session;
    },
    authorized({ auth, request }) {
      const path = request.nextUrl.pathname;
      if (path.startsWith("/admin")) {
        if (!auth?.user) return false;
        return auth.user.role === "ADMIN" || Response.redirect(new URL("/dashboard", request.nextUrl));
      }
      if (path.startsWith("/dashboard")) return Boolean(auth?.user);
      return true;
    },
  },
} satisfies NextAuthConfig;
