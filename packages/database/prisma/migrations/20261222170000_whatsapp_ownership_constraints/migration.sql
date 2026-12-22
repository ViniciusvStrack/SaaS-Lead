-- Defense in depth: make the tenant part of the WhatsApp account relationship.
-- The application already refuses reassignment; these constraints prevent a
-- future code path from attaching a number to an account from another tenant.
ALTER TABLE "WhatsAppAccount" ADD CONSTRAINT "WhatsAppAccount_id_organizationId_key" UNIQUE ("id", "organizationId");

ALTER TABLE "WhatsAppNumber" ADD CONSTRAINT "WhatsAppNumber_id_organizationId_key" UNIQUE ("id", "organizationId");

ALTER TABLE "WhatsAppNumber" DROP CONSTRAINT "WhatsAppNumber_accountId_fkey";

ALTER TABLE "WhatsAppNumber" ADD CONSTRAINT "WhatsAppNumber_accountId_organizationId_fkey"
  FOREIGN KEY ("accountId", "organizationId")
  REFERENCES "WhatsAppAccount" ("id", "organizationId")
  ON DELETE CASCADE ON UPDATE CASCADE;
