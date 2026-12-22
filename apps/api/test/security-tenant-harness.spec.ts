import { describe, expect, it } from "vitest";

import {
  AuthorizationService,
  type AuthorizationAction,
} from "../src/modules/auth/authorization.service.js";
import type { SessionRole } from "../src/modules/auth/session.service.js";

const roles: SessionRole[] = ["OWNER", "ADMIN", "AGENT"];
const actions: AuthorizationAction[] = [
  "organization.read",
  "organization.update",
  "membership.read",
  "membership.invite",
  "membership.change_role",
  "billing.manage",
  "conversation.read",
  "message.approve",
  "whatsapp.manage",
  "jarvis.operate",
];

const session = (role: SessionRole, organizationId = "org-a") => ({
  organizationId,
  userId: `${role.toLowerCase()}-user`,
  role,
});

describe("security tenant harness", () => {
  const authorization = new AuthorizationService();

  it("keeps the permission matrix explicit for every role and action", () => {
    const expected: Record<SessionRole, AuthorizationAction[]> = {
      OWNER: actions,
      ADMIN: [
        "organization.read",
        "organization.update",
        "membership.read",
        "membership.invite",
        "conversation.read",
        "message.approve",
        "whatsapp.manage",
        "jarvis.operate",
      ],
      AGENT: ["organization.read", "conversation.read", "message.approve"],
    };

    for (const role of roles) {
      for (const action of actions) {
        const allowed = (expected[role] ?? []).includes(action);
        expect(authorization.authorize(action, "org-a", session(role))).toMatchObject({
          allowed,
          reason: allowed ? "allowed" : "insufficient_role",
        });
      }
    }
  });

  it("denies every cross-tenant resource before role evaluation", () => {
    for (const role of roles) {
      for (const action of actions) {
        expect(
          authorization.authorize(
            action,
            { type: "protected-resource", organizationId: "org-b" },
            session(role, "org-a"),
          ),
        ).toEqual({ allowed: false, reason: "tenant_mismatch" });
      }
    }
  });

  it("allows same-tenant resources only when the role has the action", () => {
    expect(
      authorization.authorize(
        "jarvis.operate",
        { type: "jarvis-task", organizationId: "org-a" },
        session("ADMIN"),
      ),
    ).toEqual({ allowed: true, reason: "allowed" });
    expect(
      authorization.authorize(
        "jarvis.operate",
        { type: "jarvis-task", organizationId: "org-a" },
        session("AGENT"),
      ),
    ).toEqual({ allowed: false, reason: "insufficient_role" });
  });

  it("fails closed through require for tenant mismatch and insufficient role", () => {
    expect(() =>
      authorization.require("organization.read", session("OWNER"), {
        type: "organization",
        organizationId: "org-b",
      }),
    ).toThrow("Organization access denied");
    expect(() => authorization.require("billing.manage", session("AGENT"))).toThrow(
      "Insufficient permissions",
    );
  });
});
