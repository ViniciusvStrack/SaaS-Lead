import { describe, expect, it, vi } from "vitest";
import type { DatabaseClient } from "@saas-lead/database";
import { AuthorizationService } from "../src/modules/auth/authorization.service.js";
import type { SessionService } from "../src/modules/auth/session.service.js";
import { OpportunitiesController } from "../src/modules/opportunities/opportunities.controller.js";
import { PrismaOpportunityRead } from "../src/modules/opportunities/prisma-opportunity.read.js";

const id = "aa7ad85a-8915-4311-b85f-06a5120142bc";
const organizationId = "org-a";
const win = { expectedStatus: "OPEN", status: "WON" };

function setup() {
  const requireSession = vi.fn().mockResolvedValue({ organizationId, userId: "u", role: "OWNER" });
  const member = { organizationId, role: "AGENT", status: "ACTIVE", organization: { status: "ACTIVE" }, user: { status: "ACTIVE" } };
  const updateMany = vi.fn().mockResolvedValue({ count: 1 });
  const findFirst = vi.fn().mockResolvedValue({ id });
  const create = vi.fn().mockResolvedValue({});
  const tx = { opportunity: { updateMany, findFirst }, opportunityEvent: { create } };
  const transaction = vi.fn((run: (client: typeof tx) => Promise<unknown>) => run(tx));
  const database = {
    organizationMember: { findUnique: vi.fn().mockResolvedValue(member) },
    $transaction: transaction,
  } as unknown as DatabaseClient;
  const auth = new AuthorizationService();
  const permission = vi.spyOn(auth, "require");
  const controller = new OpportunitiesController(
    { requireSession } as unknown as SessionService, new PrismaOpportunityRead(database), database, auth,
  );
  const submit = (body: unknown) => controller.outcome(id, body, "other=x; saas_lead_session=token");
  return { submit, requireSession, member, permission, transaction, updateMany, findFirst, create };
}

describe("POST /opportunities/:id/outcome", () => {
  it.each([["OPEN", "WON"], ["OPEN", "LOST"], ["WON", "OPEN"], ["LOST", "OPEN"]])(
    "changes only status from %s to %s and attributes the event", async (expectedStatus, status) => {
      const f = setup();
      await expect(f.submit({ expectedStatus, status })).resolves.toEqual({ id, status });
      expect(f.requireSession).toHaveBeenCalledWith("token");
      expect(f.permission).toHaveBeenCalledWith("message.approve", { organizationId, userId: "u", role: "AGENT" });
      expect(f.updateMany).toHaveBeenCalledWith({ where: { id, organizationId, status: expectedStatus, ...(status==="OPEN"?{conversation:{contact:{consentRecords:{none:{organizationId,channel:"WHATSAPP",status:"REVOKED"}}}}}:{}) }, data: { status, wonValue:null, followUpAt:null, followUpNote:null, followUpAssigneeId:null, followUpVersion:{increment:1} } });
      expect(f.create).toHaveBeenCalledWith({ data: {
        organizationId, opportunityId: id, type: "STATUS_CHANGED",
        metadata: { actorUserId: "u", previousStatus: expectedStatus, status },
      } });
    },
  );

  it("rejects invalid bodies and forbidden transitions before writing", async () => {
    const f = setup();
    for (const body of [null, {}, { ...win,wonValue:"-1" }, { ...win,wonValue:"1.123" }, { ...win,wonValue:"1e6" }, { ...win,status:"LOST",wonValue:"1" }, { status: "WON" }, { ...win, knownValue: 100 }, { ...win, status: "OTHER" },
      { expectedStatus: "OTHER", status: "OPEN" }, { ...win, status: "OPEN" }, { ...win, expectedStatus: "WON" },
      { ...win, expectedStatus: "LOST" }, { expectedStatus: "WON", status: "LOST" }]) {
      await expect(f.submit(body)).rejects.toMatchObject({ status: 400 });
    }
    expect(f.transaction).not.toHaveBeenCalled();
  });

  it("rejects inactive membership despite the session role", async () => {
    const f = setup();
    f.member.status = "INACTIVE";
    await expect(f.submit(win)).rejects.toMatchObject({ status: 401 });
    expect(f.transaction).not.toHaveBeenCalled();
  });

  it("distinguishes stale status from missing or foreign opportunities", async () => {
    const f = setup();
    f.updateMany.mockResolvedValue({ count: 0 });
    await expect(f.submit(win)).rejects.toMatchObject({ status: 409 });
    f.findFirst.mockResolvedValue(null);
    await expect(f.submit(win)).rejects.toMatchObject({ status: 404 });
    expect(f.findFirst).toHaveBeenCalledWith({ where: { id, organizationId }, select: { id: true } });
    expect(f.create).not.toHaveBeenCalled();
  });

  it("propagates event failure to abort the transaction", async () => {
    const f = setup();
    f.create.mockRejectedValue(new Error("event failed"));
    await expect(f.submit(win)).rejects.toThrow("event failed");
  });
});
