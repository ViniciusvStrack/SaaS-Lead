import { createHash } from "node:crypto";
import { ForbiddenException, NotFoundException } from "@nestjs/common";

export type ApprovalAction = "DELETE" | "APPROVE_HIGH_VALUE" | "DELETE_OPPORTUNITY" | "DELETE_CONVERSATION";
export interface ApprovalRequest { id: string; organizationId: string; actorId: string; actionType: ApprovalAction; targetId: string; targetType: string; status: "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED"; metadata?: Record<string, unknown>; createdAt: Date; expiresAt: Date; confirmedAt?: Date; confirmedBy?: string; }
export interface ApprovalRequestInput { actionType: ApprovalAction; targetId: string; targetType: string; organizationId: string; actorId: string; metadata?: Record<string, unknown>; }
export interface ConfirmationDecisionInput { confirmationId: string; organizationId: string; actorId: string; decision: "APPROVE" | "REJECT"; reason?: string; }
export interface ConfirmationStore { save(request: ApprovalRequest): Promise<void>; find(organizationId: string, id: string): Promise<ApprovalRequest | undefined>; list(organizationId: string, status?: ApprovalRequest["status"]): Promise<ApprovalRequest[]>; update(organizationId: string, request: ApprovalRequest): Promise<void>; claim(organizationId: string, id: string, decision: "APPROVE" | "REJECT", actorId: string, confirmedAt: Date, reason?: string): Promise<ApprovalRequest | undefined>; }
export type SensitiveAction = (request: ApprovalRequest) => Promise<void>;

export class ConfirmationService {
  constructor(private readonly store: ConfirmationStore, private readonly now = () => new Date(), private readonly execute: SensitiveAction = async () => undefined) {}
  list(organizationId: string, status?: ApprovalRequest["status"]): Promise<ApprovalRequest[]> { return this.store.list(organizationId, status); }
  async request(input: ApprovalRequestInput): Promise<ApprovalRequest> {
    const createdAt = this.now(); const id = createHash("sha256").update(`${input.organizationId}${input.actionType}${input.targetId}${createdAt.toISOString()}`).digest("hex").slice(0, 32);
    const request: ApprovalRequest = { ...input, id, status: "PENDING", createdAt, expiresAt: new Date(createdAt.getTime() + 15 * 60_000) }; await this.store.save(request); return request;
  }
  async decide(input: ConfirmationDecisionInput): Promise<ApprovalRequest> {
    const request = await this.store.find(input.organizationId, input.confirmationId); if (!request) throw new NotFoundException("Approval request not found");
    if (request.status !== "PENDING") throw new Error("Request already processed");
    const now = this.now();
    if (request.expiresAt <= now) { const expired = { ...request, status: "EXPIRED" as const }; await this.store.update(input.organizationId, expired); throw new Error("Request expired"); }
    const updated = await this.store.claim(input.organizationId, input.confirmationId, input.decision, input.actorId, now, input.reason);
    if (!updated) throw new Error("Request already processed");
    if (input.decision === "APPROVE") await this.execute(updated); return updated;
  }
}

export class InMemoryConfirmationStore implements ConfirmationStore { private readonly requests = new Map<string, ApprovalRequest>(); private readonly claims = new Map<string, Promise<void>>(); async save(request: ApprovalRequest) { this.requests.set(request.id, request); } async find(organizationId: string, id: string) { const request = this.requests.get(id); return request?.organizationId === organizationId ? request : undefined; } async list(organizationId: string, status?: ApprovalRequest["status"]) { return [...this.requests.values()].filter((request) => request.organizationId === organizationId && (!status || request.status === status)); } async update(organizationId: string, request: ApprovalRequest) { if (request.organizationId !== organizationId || !this.requests.has(request.id)) throw new NotFoundException("Approval request not found"); this.requests.set(request.id, request); } async claim(organizationId: string, id: string, decision: "APPROVE" | "REJECT", actorId: string, confirmedAt: Date, reason?: string) { const previous = this.claims.get(id) ?? Promise.resolve(); let release!: () => void; const current = new Promise<void>((resolve) => { release = resolve; }); this.claims.set(id, previous.then(() => current)); await previous; try { const request = await this.find(organizationId, id); if (!request || request.status !== "PENDING" || request.expiresAt <= confirmedAt) return undefined; const updated = { ...request, status: decision === "APPROVE" ? "APPROVED" as const : "REJECTED" as const, confirmedAt, confirmedBy: actorId, metadata: { ...request.metadata, ...(reason ? { reason } : {}) } }; this.requests.set(id, updated); return updated; } finally { release(); if (this.claims.get(id) === current) this.claims.delete(id); } } }
