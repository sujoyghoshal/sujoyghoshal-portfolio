import { describe, expect, it } from "vitest";
import { safeAuthRedirect } from "../src/lib/auth-redirect";
import { firebaseTokenSchema, indianMobile, otpLoginSchema, phoneRequestSchema, registerSchema } from "../src/lib/validators";

describe("authentication input", () => {
  it("keeps callbacks on the application origin", () => {
    expect(safeAuthRedirect("/dashboard/profile?tab=account")).toBe("/dashboard/profile?tab=account");
    for (const target of ["//example.com", "/\\example.com", "/\texample.com", "https://example.com", null]) {
      expect(safeAuthRedirect(target)).toBe("/dashboard");
    }
  });

  it("normalizes Indian mobile numbers independently from email verification", () => {
    expect(indianMobile.parse("98765 43210")).toBe("+919876543210");
    expect(indianMobile.parse("+91 9876543210")).toBe("+919876543210");
    expect(indianMobile.parse("")).toBeNull();
    expect(indianMobile.safeParse("1234567890").success).toBe(false);
  });

  it("requires six digits and preserves leading zeroes", () => {
    expect(otpLoginSchema.parse({ email: " Client@Example.com ", code: "012345" })).toEqual({ email: "client@example.com", code: "012345" });
    expect(otpLoginSchema.safeParse({ email: "client@example.com", code: "01234" }).success).toBe(false);
    expect(otpLoginSchema.safeParse({ email: "client@example.com", code: "01234a" }).success).toBe(false);
  });

  it("normalizes phone sign-in numbers and accepts only JWT-shaped Firebase tokens", () => {
    for (const phone of ["98765 43210", "098765 43210", "919876543210", "+91 98765-43210", "0091 98765 43210"]) {
      expect(phoneRequestSchema.parse({ phone }).phone).toBe("+919876543210");
    }
    expect(phoneRequestSchema.parse({ phone: "+44 7700 900123" }).phone).toBe("+447700900123");
    for (const phone of ["", "1234567890", "+00 9876543210", "+1 212 555 0101 ext. 4"]) {
      expect(phoneRequestSchema.safeParse({ phone }).success).toBe(false);
    }
    expect(firebaseTokenSchema.safeParse(`${"a".repeat(40)}.${"b".repeat(60)}.${"c".repeat(40)}`).success).toBe(true);
    for (const token of ["", "not-a-jwt", `${"a".repeat(120)}`, `a.b.c<script>${"x".repeat(100)}`]) {
      expect(firebaseTokenSchema.safeParse(token).success).toBe(false);
    }
  });

  it("rejects new passwords that would be silently truncated by bcrypt", () => {
    const candidate = `Aa123456${"é".repeat(33)}`;
    expect(registerSchema.safeParse({ name: "Client", email: "client@example.com", password: candidate, confirm: candidate }).success).toBe(false);
  });
});
