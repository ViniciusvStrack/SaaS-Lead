ALTER TABLE "Opportunity" ADD COLUMN "wonValue" DECIMAL(14,2);
ALTER TABLE "Opportunity" ADD CONSTRAINT "Opportunity_wonValue_nonnegative"
  CHECK ("wonValue" IS NULL OR "wonValue" >= 0);
