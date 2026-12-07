CREATE TABLE "email_login_codes" (
    "email" TEXT PRIMARY KEY,
    "id" TEXT NOT NULL UNIQUE,
    "digest" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0 CHECK ("attempts" >= 0),
    "usedAt" TIMESTAMP(3)
);

CREATE INDEX "email_login_codes_expiresAt_idx" ON "email_login_codes" ("expiresAt");
