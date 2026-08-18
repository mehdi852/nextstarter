-- AlterTable
-- Session invalidation cutoff for "sign out everywhere" / password-change /
-- account-deletion. JWTs minted before this instant are rejected by the DAL.
ALTER TABLE "users" ADD COLUMN "sessionsInvalidatedAt" TIMESTAMP(3);
