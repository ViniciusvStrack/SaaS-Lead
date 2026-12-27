import { expect, it, vi } from "vitest";
import type { DatabaseClient } from "@saas-lead/database";
import { AuthorizationService } from "../src/modules/auth/authorization.service.js";
import type { SessionService } from "../src/modules/auth/session.service.js";
import { OpportunitiesController } from "../src/modules/opportunities/opportunities.controller.js";
import { PrismaOpportunityRead } from "../src/modules/opportunities/prisma-opportunity.read.js";

const id = "aa7ad85a-8915-4311-b85f-06a5120142bc";
const userId = "aa7ad85a-8915-4311-b85f-06a5120142bd";
const organizationId = "org";
const input = { expectedVersion: 0, assigneeId: userId, dueAt: "2099-01-01T12:00:00Z", note: "Call" };
const complete = { expectedVersion: 0, complete: true };
const clear = { followUpAt: null, followUpAssigneeId: null, followUpNote: null, followUpVersion: { increment: 1 } };

function setup(role = "AGENT") {
  const active = { status: "ACTIVE" };
  const member = { organizationId, role, ...active, user: active, organization: active };
  const row = { id, status: "OPEN", followUpVersion: 0, followUpAt: null, followUpAssigneeId: null };
  const opportunity = {
    findFirst: vi.fn().mockResolvedValue(row), findMany: vi.fn().mockResolvedValue([{ ...row, followUpVersion: 2 }]),
    updateMany: vi.fn().mockResolvedValue({ count: 1 }),
  };
  const organizationMember = {
    findUnique: vi.fn().mockResolvedValue(member), findFirst: vi.fn().mockResolvedValue({ userId }),
    findMany: vi.fn().mockResolvedValue([{ userId, user: { name: "Ana" } }]),
  };
  const create = vi.fn();
  const tx = { opportunity, organizationMember, opportunityEvent: { create } };
  const db = { ...tx, $transaction: (run: (client: typeof tx) => unknown) => run(tx) } as unknown as DatabaseClient;
  const sessions = { requireSession: async () => ({ userId, organizationId }) } as unknown as SessionService;
  const controller = new OpportunitiesController(sessions, new PrismaOpportunityRead(db), db, new AuthorizationService());
  return { controller, opportunity, organizationMember, create, row };
}

it("returns the current version even after completion", async () => {
  const { controller, opportunity } = setup();
  await expect(controller.returns(id)).resolves.toEqual({
    viewerId: userId, canDelegate: false, members: [{ userId, name: "Ana" }], items: [], version: 2,
  });
  expect(opportunity.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { organizationId, id, status: "OPEN" } }));
  await expect(controller.returns("invalid")).rejects.toMatchObject({ status: 400 });
});

it("lists all pending open returns in UTC", async () => {
  const { controller, opportunity } = setup("OWNER");
  opportunity.findMany.mockResolvedValue(Array(51).fill({
    id, followUpAt: new Date(input.dueAt), followUpAssigneeId: userId, followUpNote: input.note,
    followUpVersion: 1, conversation: { contact: { displayName: "Ana" } },
  }));
  const result = await controller.returns();
  expect(result.canDelegate).toBe(true);
  expect(result.items).toHaveLength(51);
  expect(result.items[0]).toEqual({ id, contactName: "Ana", assigneeId: userId, note: "Call", version: 1, dueAt: "2099-01-01T12:00:00.000Z" });
  const query = opportunity.findMany.mock.calls[0]![0];
  expect(query.where).toEqual({ organizationId, status: "OPEN", followUpAt: { not: null } });
  expect(query.take).toBeUndefined();
});

it("checks active membership and writes conditionally", async () => {
  const f = setup();
  await expect(f.controller.saveReturn(id, input)).resolves.toEqual({ id, version: 1 });
  expect(f.organizationMember.findFirst).toHaveBeenCalledWith(expect.objectContaining({
    where: { organizationId, userId, status: "ACTIVE", user: { status: "ACTIVE" } },
  }));
  expect(f.opportunity.updateMany).toHaveBeenCalledWith({
    where: { organizationId, id, status: "OPEN", followUpVersion: 0 },
    data: { followUpAt: new Date(input.dueAt), followUpNote: "Call", followUpAssigneeId: userId, followUpVersion: { increment: 1 } },
  });
  expect(f.create).toHaveBeenCalledOnce();
});

it("rejects invalid input, delegation by agents and changes to others' returns", async () => {
  const f = setup();
  for (const patch of [{ note: " " }, { note: "x".repeat(301) }, { dueAt: "2020-01-01T00:00:00Z" },
    { dueAt: "2099-02-30T00:00:00Z" }, { dueAt: "2099-01-01T00:00:00" }, { complete: true }, { expectedVersion: -1 }]) {
    await expect(f.controller.saveReturn(id, { ...input, ...patch })).rejects.toMatchObject({ status: 400 });
  }
  await expect(f.controller.saveReturn(id, { ...input, assigneeId: id })).rejects.toMatchObject({ status: 403 });
  await expect(f.controller.saveReturn(id, complete)).rejects.toMatchObject({ status: 409 });
  f.opportunity.findFirst.mockResolvedValue({ ...f.row, followUpAt: new Date(), followUpAssigneeId: id });
  for (const body of [input, complete]) await expect(f.controller.saveReturn(id, body)).rejects.toMatchObject({ status: 403 });
  expect(f.opportunity.updateMany).not.toHaveBeenCalled();
});

it("rejects inactive assignees and concurrent edits without events", async () => {
  const f = setup("ADMIN");
  const delegated = { ...input, assigneeId: id };
  f.organizationMember.findFirst.mockResolvedValueOnce(null);
  await expect(f.controller.saveReturn(id, delegated)).rejects.toMatchObject({ status: 400 });
  f.opportunity.updateMany.mockResolvedValue({ count: 0 });
  await expect(f.controller.saveReturn(id, delegated)).rejects.toMatchObject({ status: 409 });
  expect(f.create).not.toHaveBeenCalled();
});

it("increments on completion and outcome", async () => {
  const f = setup();
  f.opportunity.findFirst.mockResolvedValue({ ...f.row, followUpAt: new Date(), followUpAssigneeId: userId, followUpVersion: 3 });
  await expect(f.controller.saveReturn(id, { ...complete, expectedVersion: 3 })).resolves.toEqual({ id, version: 4 });
  expect(f.opportunity.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: clear }));
  await f.controller.outcome(id, { expectedStatus: "OPEN", status: "WON" });
  expect(f.opportunity.updateMany).toHaveBeenLastCalledWith(expect.objectContaining({ data: { ...clear, status: "WON", wonValue: null } }));
});
