import { ForbiddenException, Injectable } from "@nestjs/common";

import type { SessionRole } from "./session.service.js";

export type AuthorizationAction =
  | "organization.read"
  | "organization.update"
  | "membership.read"
  | "membership.invite"
  | "membership.change_role"
  | "billing.manage"
  | "conversation.read"
  | "message.approve"
  | "whatsapp.manage"
  | "jarvis.operate";

export interface AuthorizationContext {
  organizationId: string;
  userId: string;
  role: SessionRole;
}

export interface AuthorizationDecision {
  allowed: boolean;
  reason: "allowed" | "insufficient_role" | "tenant_mismatch";
}

const permissions: Record<SessionRole, ReadonlySet<AuthorizationAction>> = {
  OWNER: new Set([
    "organization.read", "organization.update", "membership.read", "membership.invite",
    "membership.change_role", "billing.manage", "conversation.read", "message.approve", "whatsapp.manage", "jarvis.operate",
  ]),
  ADMIN: new Set([
    "organization.read", "organization.update", "membership.read", "membership.invite",
    "conversation.read", "message.approve", "whatsapp.manage", "jarvis.operate",
  ]),
  AGENT: new Set(["organization.read", "conversation.read", "message.approve"]),
};

@Injectable()
export class AuthorizationService {
  require(action: AuthorizationAction, context: AuthorizationContext, resource?: string | { type: string; organizationId: string }): void {
    const decision = this.authorize(action, resource ?? context.organizationId, context);
    if (!decision.allowed) throw new ForbiddenException(decision.reason === "tenant_mismatch" ? "Organization access denied" : "Insufficient permissions");
  }
  authorize(
    action: AuthorizationAction,
    resource: string | { type: string; organizationId: string },
    context: AuthorizationContext,
  ): AuthorizationDecision {
    if (typeof resource !== "string" && resource.organizationId !== context.organizationId) {
      return { allowed: false, reason: "tenant_mismatch" };
    }
    const allowed = permissions[context.role].has(action);
    return { allowed, reason: allowed ? "allowed" : "insufficient_role" };
  }
}
