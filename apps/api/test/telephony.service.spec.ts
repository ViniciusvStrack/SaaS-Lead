import { describe, expect, it, vi } from "vitest";
import { InMemoryCallRepository, TelephonyService } from "../src/modules/telephony/telephony.service.js";
const call = (organizationId = "org-a", occurredAt = new Date("2026-12-21T10:00:00Z")) => ({ organizationId, phoneNumber: "+5511999999999", direction: "INBOUND" as const, status: "ANSWERED" as const, occurredAt });
describe("TelephonyService", () => {
  it("rejects calls without a phone number or valid direction", async () => { const service = new TelephonyService({ sendMessage: vi.fn() }, new InMemoryCallRepository()); await expect(service.createCallRecord({ ...call(), phoneNumber: "" })).rejects.toThrow("phoneNumber is required"); await expect(service.createCallRecord({ ...call(), direction: "UNKNOWN" as never })).rejects.toThrow("direction must be INBOUND or OUTBOUND"); });
  it("sends a message through the provider and records calls by tenant", async () => {
    const provider = { sendMessage: vi.fn().mockResolvedValue({ messageId: "msg-1", status: "SENT" as const }) }; const repository = new InMemoryCallRepository(); const service = new TelephonyService(provider, repository);
    await expect(service.sendMessage({ phoneNumberId: "phone-1", to: "+5511", content: "Olá", idempotencyKey: "key-1" })).resolves.toEqual({ messageId: "msg-1", status: "SENT" });
    await service.createCallRecord(call()); await service.createCallRecord(call("org-b")); await expect(service.getCallRecords("org-a")).resolves.toHaveLength(1);
  });
  it("executes hold, transfer and hangup commands", async () => {
    const repository = new InMemoryCallRepository(); const service = new TelephonyService({ sendMessage: vi.fn() }, repository); const created = await service.createCallRecord(call());
    await expect(service.command("org-a", created.id, { callId: created.id, command: "HOLD" })).resolves.toMatchObject({ newStatus: "ON_HOLD" });
    await expect(service.command("org-a", created.id, { callId: created.id, command: "TRANSFER", transferTo: "+5521" })).resolves.toMatchObject({ newStatus: "TRANSFERRING" });
    await expect(service.command("org-a", created.id, { callId: created.id, command: "HANGUP" })).resolves.toMatchObject({ newStatus: "COMPLETED" });
  });
  it("requires a transfer target and hides calls from another tenant", async () => {
    const repository = new InMemoryCallRepository(); const service = new TelephonyService({ sendMessage: vi.fn() }, repository); const created = await service.createCallRecord(call());
    await expect(service.command("org-a", created.id, { callId: created.id, command: "TRANSFER" })).rejects.toThrow("transferTo is required");
    await expect(service.command("org-b", created.id, { callId: created.id, command: "HOLD" })).rejects.toThrow("Call not found");
  });
});
