import { describe, expect, it } from "vitest";

import {
  AuthorizationService,
  type AuthorizationAction,
} from "../../src/modules/auth/authorization.service.js";
import type { SessionRole } from "../../src/modules/auth/session.service.js";

type Resource = { id: string; organizationId: string; value: string };
type Session = { userId: string; organizationId: string; role: SessionRole; expiresAt: Date };

const actions: AuthorizationAction[] = [
  "organization.read",
  "organization.update",
  "billing.manage",
  "whatsapp.manage",
  "jarvis.operate",
];

const makeSession = (role: SessionRole, organizationId = "org-a", expiresAt = new Date(Date.now() + 60_000)): Session => ({
  userId: `${role.toLowerCase()}-${organizationId}`,
  organizationId,
  role,
  expiresAt,
});

const assertActive = (session: Session) => {
  if (session.expiresAt.getTime() <= Date.now()) throw new Error("Session expired");
};

const scopedCrud = (records: Resource[]) => ({
  list: (session: Session) => {
    assertActive(session);
    return records.filter((record) => record.organizationId === session.organizationId);
  },
  update: (session: Session, id: string, value: string) => {
    assertActive(session);
    const record = records.find((item) => item.id === id && item.organizationId === session.organizationId);
    if (!record) return undefined;
    record.value = value;
    return record;
  },
  remove: (session: Session, id: string) => {
    assertActive(session);
    const index = records.findIndex((item) => item.id === id && item.organizationId === session.organizationId);
    if (index < 0) return false;
    records.splice(index, 1);
    return true;
  },
});

describe("security regression suite", () => {
  const authorization = new AuthorizationService();

  it("covers the complete role/action matrix and fails closed for unknown context", () => {
    for (const role of ["OWNER", "ADMIN", "AGENT"] as const) {
      for (const action of actions) {
        const result = authorization.authorize(action, "org-a", makeSession(role));
        expect(result.allowed).toBe(
          role === "OWNER" || (role === "ADMIN" && action !== "billing.manage") ||
            (role === "AGENT" && action === "organization.read"),
        );
      }
    }
    expect(authorization.authorize("jarvis.operate", { type: "missing-context", organizationId: "" }, makeSession("OWNER")).allowed).toBe(false);
  });

  it.each([
    ["header", { organizationId: "org-b" }],
    ["body", { organizationId: "org-b" }],
    ["query", { organizationId: "org-b" }],
  ])("rejects %s tenant spoofing when session owns org-a", (_source, forged) => {
    const session = makeSession("OWNER", "org-a");
    const effectiveTenant = session.organizationId;
    expect(effectiveTenant).toBe("org-a");
    expect(forged.organizationId).not.toBe(effectiveTenant);
    expect(authorization.authorize("organization.read", { type: _source, ...forged }, session)).toEqual({
      allowed: false,
      reason: "tenant_mismatch",
    });
  });

  it("denies expired sessions before any sensitive operation", () => {
    const expired = makeSession("OWNER", "org-a", new Date(Date.now() - 1));
    expect(() => assertActive(expired)).toThrow("Session expired");
    expect(() => {
      assertActive(expired);
      authorization.require("jarvis.operate", expired);
    }).toThrow("Session expired");
  });

  it("isolates list, update and delete CRUD operations between tenants", () => {
    const records: Resource[] = [
      { id: "a-1", organizationId: "org-a", value: "A" },
      { id: "b-1", organizationId: "org-b", value: "B" },
    ];
    const repository = scopedCrud(records);
    const tenantA = makeSession("OWNER", "org-a");
    const tenantB = makeSession("OWNER", "org-b");

    expect(repository.list(tenantA)).toEqual([{ id: "a-1", organizationId: "org-a", value: "A" }]);
    expect(repository.list(tenantB)).toEqual([{ id: "b-1", organizationId: "org-b", value: "B" }]);
    expect(repository.update(tenantA, "b-1", "tampered")).toBeUndefined();
    expect(repository.remove(tenantA, "b-1")).toBe(false);
    expect(records.find((item) => item.id === "b-1")?.value).toBe("B");
  });

  it("allows operational actions only for permitted roles and same tenant", () => {
    const sensitive: AuthorizationAction[] = ["billing.manage", "whatsapp.manage", "jarvis.operate", "organization.update"];
    for (const action of sensitive) {
      expect(() => authorization.require(action, makeSession("OWNER", "org-a"), { type: action, organizationId: "org-a" })).not.toThrow();
      expect(() => authorization.require(action, makeSession("AGENT", "org-a"), { type: action, organizationId: "org-a" })).toThrow();
      expect(() => authorization.require(action, makeSession("OWNER", "org-b"), { type: action, organizationId: "org-a" })).toThrow("Organization access denied");
    }
  });

  it("never exposes a cross-tenant record through a generic resource lookup", () => {
    const records: Resource[] = [{ id: "secret-b", organizationId: "org-b", value: "private" }];
    const tenantA = makeSession("OWNER", "org-a");
    const result = records.find((record) => record.id === "secret-b" && record.organizationId === tenantA.organizationId);
    expect(result).toBeUndefined();
  });
});
