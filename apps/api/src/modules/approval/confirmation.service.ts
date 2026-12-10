import { Injectable, NotFoundException } from "@nestjs/common";
import type { DatabaseClient } from "@saas-lead/database";
import type { TenantContext } from "@saas-lead/database";
import { createHash } from "node:crypto";

export interface ApprovalRequestInput {
  actionType: "DELETE" | "APPROVE_HIGH_VALUE" | "DELETE_OPPORTUNITY" | "DELETE_CONVERSATION";
  targetId: string;
  targetType: string;
  organizationId: string;
  actorId: string;
  metadata?: Record<string, unknown>;
}

export interface ApprovalRequest {
  id: string;
  organizationId: string;
  actorId: string;
  actionType: string;
  targetId: string;
  targetType: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED";
  metadata?: Record<string, unknown>;
  createdAt: Date;
  expiresAt: Date;
  confirmedAt?: Date;
  confirmedBy?: string;
}

export interface ConfirmationDecisionInput {
  confirmationId: string;
  actorId: string;
  decision: "APPROVE" | "REJECT";
  reason?: string;
}

export class ConfirmationService {
  constructor(private readonly database: DatabaseClient) {}

  async createRequest(input: CreateConfirmationInput): Promise<ApprovalRequest> {
    const confirmationId = createHash("sha256").update(`${input.organizationId}:${input.actionType}:${input.targetId}:${Date.now()}`).digest("hex").slice(0, 32);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutos para confirmar

    const request = await this.database.confirmationRequest.create({
      data: {
        id: confirmationId,
        organizationId: input.organizationId,
        actorId: input.actorId,
        actionType: input.actionType,
        targetId: input.targetId,
        targetType: input.targetType,
        status: "PENDING",
        ...(input.metadata ? { metadata: input.metadata } : {}),
        expiresAt,
      },
    });

    return {
      id: request.id,
      organizationId: request.organizationId,
      actorId: request.actorId,
      actionType: request.actionType,
      targetId: request.targetId,
      targetType: request.targetType,
      status: request.status,
      ...(request.metadata ? { metadata: request.metadata } : {}),
      createdAt: request.createdAt,
      expiresAt: request.expiresAt,
    };
  }

  async confirm(requestId: string, actorId: string, decision: "APPROVE" | "REJECT", reason?: string): Promise<ApprovalRequest> {
    const request = await this.database.confirmationRequest.findFirst({
      where: { id: requestId },
    });

    if (!request) {
      throw new NotFoundException("Confirmation request not found");
    }

    if (request.status !== "PENDING") {
      throw new Error(`Request already ${request.status}`);
    }

    if (request.expiresAt < new Date()) {
      await this.database.confirmationRequest.update({
        where: { id: requestId },
        data: { status: "EXPIRED" },
      });
      throw new Error("Confirmation request has expired");
    }

    const updated = await this.database.confirmationRequest.update({
      where: { id: requestId },
      data: {
        status: decision === "APPROVE" ? "APPROVED" : "REJECTED",
        ...(decision === "APPROVE" ? { confirmedAt: new Date(), confirmedBy: actorId } : {}),
        ...(reason ? { metadata: { ...(request.metadata as Record<string, unknown> || {}), confirmationReason: reason } } : {}),
      },
    });

    return {
      id: updated.id,
      organizationId: updated.organizationId,
      actorId: updated.actorId,
      actionType: updated.actionType,
      targetId: updated.targetId,
      targetType: updated.targetType,
      status: updated.status,
      ...(updated.metadata ? { metadata: updated.metadata } : {}),
      createdAt: updated.createdAt,
      expiresAt: updated.expiresAt,
      ...(updated.confirmedAt ? { confirmedAt: updated.confirmedAt } : {}),
      ...(updated.confirmedBy ? { confirmedBy: updated.confirmedBy } : {}),
    };
  }

  async getRequest(requestId: string): Promise<ApprovalRequest | null> {
    const request = await this.database.confirmationRequest.findFirst({
      where: { id: requestId },
    });

    if (!request) return null;

    return {
      id: request.id,
      organizationId: request.organizationId,
      actorId: request.actorId,
      actionType: request.actionType,
      targetId: request.targetId,
      targetType: request.targetType,
      status: request.status,
      ...(request.metadata ? { metadata: request.metadata } : {}),
      createdAt: request.createdAt,
      expiresAt: request.expiresAt,
      ...(request.confirmedAt ? { confirmedAt: request.confirmedAt } : {}),
      ...(request.confirmedBy ? { confirmedBy: request.confirmedBy } : {}),
    };
  }

  async isApproved(requestId: string): Promise<boolean> {
    const request = await this.database.confirmationRequest.findFirst({
      where: { id: requestId },
    });

    if (!request) return false;
    return request.status === "APPROVED";
  }

  async getPendingRequests(organizationId: string): Promise<ApprovalRequest[]> {
    const requests = await this.database.confirmationRequest.findMany({
      where: { organizationId, status: "PENDING" },
      orderBy: { createdAt: "desc" },
    });

    return requests.map((r) => ({
      id: r.id,
      organizationId: r.organizationId,
      actorId: r.actorId,
      actionType: r.actionType,
      targetId: r.targetId,
      targetType: r.targetType,
      status: r.status,
      ...(r.metadata ? { metadata: r.metadata } : {}),
      createdAt: r.createdAt,
      expiresAt: r.expiresAt,
    }));
  }
}

export interface CreateConfirmationInput {
  actionType: "DELETE" | "APPROVE_HIGH_VALUE" | "DELETE_OPPORTUNITY" | "DELETE_CONVERSATION";
  targetId: string;
  targetType: string;
  organizationId: string;
  actorId: string;
  metadata?: Record<string, unknown>;
}
