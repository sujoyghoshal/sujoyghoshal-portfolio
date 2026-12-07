ALTER TABLE "users" ADD COLUMN "verifiedPhone" TEXT;
CREATE UNIQUE INDEX "users_verifiedPhone_key" ON "users"("verifiedPhone");

CREATE TYPE "PhoneCodePurpose" AS ENUM ('LINK', 'LOGIN');
CREATE TABLE "phone_codes" (
    "userId" TEXT NOT NULL,
    "purpose" "PhoneCodePurpose" NOT NULL,
    "phone" TEXT NOT NULL,
    "verificationSid" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "phone_codes_pkey" PRIMARY KEY ("userId", "purpose"),
    CONSTRAINT "phone_codes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "phone_codes_expiresAt_idx" ON "phone_codes"("expiresAt");
