CREATE TABLE "Task" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "opportunityId" UUID,
  "title" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
  "createdById" TEXT NOT NULL,
  "knownValue" DECIMAL(14,2),
  "dueDate" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Task_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Task_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Task_organizationId_opportunityId_key" ON "Task"("organizationId", "opportunityId");
CREATE INDEX "Task_organizationId_status_priority_idx" ON "Task"("organizationId", "status", "priority");
CREATE TABLE "CalendarEvent" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "taskId" UUID,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "startDate" TIMESTAMP(3) NOT NULL,
  "endDate" TIMESTAMP(3) NOT NULL,
  "assigneeId" TEXT,
  "location" TEXT,
  "meetingLink" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CalendarEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CalendarEvent_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "CalendarEvent_organizationId_startDate_endDate_idx" ON "CalendarEvent"("organizationId", "startDate", "endDate");
CREATE TABLE "ApprovalRequest" (
  "id" VARCHAR(32) NOT NULL,
  "organizationId" UUID NOT NULL,
  "actorId" TEXT NOT NULL,
  "actionType" TEXT NOT NULL,
  "targetId" TEXT NOT NULL,
  "targetType" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "confirmedAt" TIMESTAMP(3),
  "confirmedBy" TEXT,
  CONSTRAINT "ApprovalRequest_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ApprovalRequest_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "ApprovalRequest_organizationId_status_expiresAt_idx" ON "ApprovalRequest"("organizationId", "status", "expiresAt");
CREATE TABLE "AuditDecision" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "actorId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "targetType" TEXT NOT NULL,
  "targetId" TEXT NOT NULL,
  "decision" TEXT NOT NULL,
  "reasoning" TEXT NOT NULL,
  "confidence" DECIMAL(5,4),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditDecision_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AuditDecision_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "AuditDecision_organizationId_createdAt_idx" ON "AuditDecision"("organizationId", "createdAt");
CREATE INDEX "AuditDecision_organizationId_actorId_createdAt_idx" ON "AuditDecision"("organizationId", "actorId", "createdAt");
CREATE INDEX "AuditDecision_organizationId_targetId_createdAt_idx" ON "AuditDecision"("organizationId", "targetId", "createdAt");
