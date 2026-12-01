import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: { id: string; role: "ADMIN" | "CLIENT"; tv: number } & DefaultSession["user"];
  }
  interface User {
    role?: "ADMIN" | "CLIENT";
    tv?: number;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id?: string;
    role?: "ADMIN" | "CLIENT";
    tv?: number;
  }
}
