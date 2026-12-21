import { randomBytes } from "node:crypto";

import { Inject, Injectable } from "@nestjs/common";
import type { DatabaseClient } from "@saas-lead/database";

import { hashOpaqueToken, type SessionRole } from "../auth/session.service.js";

export interface InvitationRecord {
  tokenHash: string;
  email: string;
  organizationId: string;
  role: SessionRole;
  expiresAt: Date;
  acceptedBy?: string;
  acceptedAt?: Date;
}

export interface InvitationStore {
  save(invitation: InvitationRecord): Promise<void>;
  findByHash(tokenHash: string): Promise<InvitationRecord | undefined>;
  listByOrganization(organizationId: string): Promise<InvitationRecord[]>;
  revokeByEmail(organizationId: string, email: string): Promise<boolean>;
}

@Injectable()
export class InMemoryInvitationStore implements InvitationStore {
  private readonly invitations = new Map<string, InvitationRecord>();

  async save(invitation: InvitationRecord): Promise<void> {
    this.invitations.set(invitation.tokenHash, invitation);
  }

  async findByHash(tokenHash: string): Promise<InvitationRecord | undefined> {
    return this.invitations.get(tokenHash);
  }

  async listByOrganization(organizationId: string): Promise<InvitationRecord[]> {
    return [...this.invitations.values()].filter((invitation) => invitation.organizationId === organizationId);
  }

  async revokeByEmail(organizationId: string, email: string): Promise<boolean> { const entry = [...this.invitations.entries()].find(([, invitation]) => invitation.organizationId === organizationId && invitation.email === email && !invitation.acceptedAt); if (!entry) return false; this.invitations.delete(entry[0]); return true; }
}

export class PrismaInvitationStore implements InvitationStore {
  constructor(private readonly database: DatabaseClient) {}

  async save(invitation: InvitationRecord): Promise<void> {
    await this.database.invitation.upsert({
      where: { tokenHash: invitation.tokenHash },
      create: invitation,
      update: { email: invitation.email, role: invitation.role, expiresAt: invitation.expiresAt, acceptedBy: invitation.acceptedBy ?? null, acceptedAt: invitation.acceptedAt ?? null },
    });
  }

  async findByHash(tokenHash: string): Promise<InvitationRecord | undefined> {
    const invitation = await this.database.invitation.findUnique({ where: { tokenHash } });
    if (!invitation) return undefined;
    const { acceptedBy, acceptedAt, ...base } = invitation;
    return { ...base, ...(acceptedBy ? { acceptedBy } : {}), ...(acceptedAt ? { acceptedAt } : {}) };
  }

  async listByOrganization(organizationId: string): Promise<InvitationRecord[]> {
    const invitations = await this.database.invitation.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } });
    return invitations.map(({ acceptedBy, acceptedAt, ...base }) => ({ ...base, ...(acceptedBy ? { acceptedBy } : {}), ...(acceptedAt ? { acceptedAt } : {}) }));
  }

  async revokeByEmail(organizationId: string, email: string): Promise<boolean> { const result = await this.database.invitation.deleteMany({ where: { organizationId, email, acceptedAt: null } }); return result.count > 0; }
}

@Injectable()
export class InvitationService {
  constructor(
    @Inject("INVITATION_STORE") private readonly store: InvitationStore,
    @Inject("INVITATION_NOW") private readonly now: () => Date,
  ) {}

  async create(input: Omit<InvitationRecord, "tokenHash" | "acceptedAt" | "acceptedBy">): Promise<string> {
    const token = randomBytes(32).toString("base64url");
    await this.store.save({ ...input, tokenHash: hashOpaqueToken(token) });
    return token;
  }

  async accept(token: string, userId: string): Promise<Pick<InvitationRecord, "email" | "organizationId" | "role">> {
    const invitation = await this.store.findByHash(hashOpaqueToken(token));
    const invalid =
      !invitation || invitation.acceptedAt !== undefined || invitation.expiresAt.getTime() <= this.now().getTime();
    if (invalid) throw new Error("Invitation is invalid");

    invitation.acceptedAt = this.now();
    invitation.acceptedBy = userId;
    await this.store.save(invitation);
    return { email: invitation.email, organizationId: invitation.organizationId, role: invitation.role };
  }

  async list(organizationId: string): Promise<InvitationRecord[]> {
    return this.store.listByOrganization(organizationId);
  }

  async revokeByEmail(organizationId: string, email: string): Promise<boolean> { return this.store.revokeByEmail(organizationId, email); }
}
