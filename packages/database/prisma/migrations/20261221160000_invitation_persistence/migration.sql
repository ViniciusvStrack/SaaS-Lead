CREATE TABLE "Invitation" (
  "tokenHash" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "organizationId" UUID NOT NULL,
  "role" "MemberRole" NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "acceptedBy" UUID,
  "acceptedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Invitation_pkey" PRIMARY KEY ("tokenHash"),
  CONSTRAINT "Invitation_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Invitation_organizationId_email_acceptedAt_key" ON "Invitation"("organizationId", "email", "acceptedAt");
CREATE INDEX "Invitation_organizationId_expiresAt_idx" ON "Invitation"("organizationId", "expiresAt");
