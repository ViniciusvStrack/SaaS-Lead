import { Injectable } from "@nestjs/common";
import type { DatabaseClient } from "@saas-lead/database";
import type { TenantContext } from "@saas-lead/database";

export interface AuditDecisionInput {
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  organizationId: string;
  decision: string;
  reasoning: string;
  confidence?: number;
  metadata?: Record<string, unknown>;
}

export interface AuditDecision {
  id: string;
  organizationId: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  decision: string;
  reasoning: string;
  confidence?: number;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

export class AuditDecisionService {
  constructor(private readonly database: DatabaseClient) {}

  async recordDecision(input: AuditDecisionInput): Promise<AuditDecision> {
    const decision = await this.database.auditLog.create({
      data: {
        organizationId: input.organizationId,
        actorType: "AGENT",
        actorId: input.actorId,
        action: input.action,
        resourceType: input.targetType,
        resourceId: input.targetId,
        contextSnapshot: input.metadata,
        metadata: input.metadata,
      },
    });

    return {
      id: decision.id,
      organizationId: decision.organizationId,
      actorId: decision.actorId,
      action: decision.action,
      targetType: decision.resourceType,
      targetId: decision.resourceId!,
      decision: decision.decision,
      reasoning: input.reasoning,
      confidence: input.confidence,
      metadata: input.metadata,
      createdAt: decision.createdAt,
    };
  }

  async getDecisionsByOrganization(organizationId: string, limit: number = 50): Promise<AuditDecision[]> {
    const decisions = await this.database.auditLog.findMany({
      where: { organizationId },
      orderBy: { occurredAt: "desc" },
      take: limit,
    });

    return decisions.map((d) => ({
      id: d.id,
      organizationId: d.organizationId,
      actorId: d.actorId,
      action: d.action,
      targetType: d.resourceType,
      targetId: d.resourceId!,
      decision: d.decision,
      reasoning: d.contextSnapshot?.reasoning || "",
      confidence: d.contextSnapshot?.confidence,
      metadata: d.contextSnapshot,
      createdAt: d.createdAt,
    }));
  }

  async getDecisionsByActor(actorId: string, limit: number = 50): Promise<AuditDecision[]> {
    const decisions = await this.database.auditLog.findMany({
      where: { actorId },
      orderBy: { occurredAt: "desc" },
      take: limit,
    });

    return decisions.map((d) => ({
      id: d.id,
      organizationId: d.organizationId,
      actorId: d.actorId,
      action: d.action,
      targetType: d.resourceType,
      targetId: d.resourceId!,
      decision: d.decision,
      reasoning: d.contextSnapshot?.reasoning || "",
      confidence: d.contextSnapshot?.confidence,
      metadata: d.contextSnapshot,
      createdAt: d.createdAt,
    }));
  }

  async getDecisionsByTarget(organizationId: string, targetType: string, targetId: string): Promise<AuditDecision[]> {
    const decisions = await this.database.auditLog.findMany({
      where: { organizationId, resourceType: targetType, resourceId: targetId },
      orderBy: { occurredAt: "desc" },
    });

    return decisions.map((d) => ({
      id: d.id,
      organizationId: d.organizationId,
      actorId: d.actorId,
      action: d.action,
      targetType: d.resourceType,
      targetId: d.resourceId!,
      decision: d.decision,
      reasoning: d.contextSnapshot?.reasoning || "",
      confidence: d.contextSnapshot?.confidence,
      metadata: d.contextSnapshot,
      createdAt: d.createdAt,
    }));
  }

  async getDecisionStats(organizationId: string): Promise<{
    totalDecisions: number;
    decisionsByType: Record<string, number>;
    decisionsByActor: Record<string, number>;
    decisionsByOutcome: Record<string, number>;
  }> {
    const decisions = await this.database.auditLog.findMany({
      where: { organizationId },
    });

    const decisionsByType: Record<string, number> = {};
    const decisionsByActor: Record<string, number> = {};
    const decisionsByOutcome: Record<string, number> = {};

    for (const d of decisions) {
      decisionsByType[d.action] = (decisionsByType[d.action] || 0) + 1;
      decisionsByActor[d.actorId] = (decisionsByActor[d.actorId] || 0) + 1;
      decisionsByOutcome[d.decision] = (decisionsByOutcome[d.decision] || 0) + 1;
    }

    return {
      totalDecisions: decisions.length,
      decisionsByType,
      decisionsByActor,
      decisionsByOutcome,
    };
  }
}
