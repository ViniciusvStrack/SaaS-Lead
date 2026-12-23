ALTER TABLE "Opportunity"
  ADD COLUMN "followUpAt" TIMESTAMP(3),
  ADD COLUMN "followUpAssigneeId" UUID,
  ADD COLUMN "followUpNote" TEXT,
  ADD COLUMN "followUpVersion" INTEGER NOT NULL DEFAULT 0,
  ADD CONSTRAINT "Opportunity_followUp_complete" CHECK (
    num_nonnulls("followUpAt","followUpAssigneeId","followUpNote") IN (0,3)
  );
CREATE INDEX "Opportunity_organizationId_status_followUpAt_idx"
  ON "Opportunity" ("organizationId","status","followUpAt");
