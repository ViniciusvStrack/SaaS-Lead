import { describe, expect, it, vi } from "vitest";
import { TasksService, type TaskRepository } from "../src/modules/tasks/tasks.service.js";

const policy = { consentStatus: "GRANTED" as const, optedOut: false, withinCustomerCareWindow: true, templateStatus: "APPROVED" as const, cooldownSatisfied: true, accountActive: true, actorCanApprove: true, contentHash: "same", approvedContentHash: "same" };
function repository(): TaskRepository { return { findByOpportunity: vi.fn().mockResolvedValue(undefined), list: vi.fn().mockResolvedValue([]), create: vi.fn().mockImplementation(async (task) => ({ id: "task-1", ...task })) }; }
describe("TasksService", () => {
  it("creates a task for a high priority opportunity", async () => {
    const store = repository();
    await expect(new TasksService(store).createFromOpportunity({ organizationId: "org-a", opportunityId: "opp-1", title: "Lead quente", priority: "HIGH", contactId: "contact-1", suggestionContent: "Retornar hoje", policy })).resolves.toMatchObject({ title: "Aprovar envio: Lead quente", status: "PENDING", createdById: "system" });
    expect(store.create).toHaveBeenCalledOnce();
  });
  it("does not create low priority tasks or duplicates", async () => {
    const store = repository();
    await expect(new TasksService(store).createFromOpportunity({ organizationId: "org-a", opportunityId: "opp-1", title: "Lead", priority: "LOW", contactId: "contact-1", suggestionContent: "Aguardar", policy })).resolves.toBeUndefined();
    const existing = { id: "task-existing", organizationId: "org-a", opportunityId: "opp-1", title: "existing", content: "", status: "PENDING" as const, priority: "HIGH", createdById: "system" as const };
    (store.findByOpportunity as ReturnType<typeof vi.fn>).mockResolvedValue(existing);
    await expect(new TasksService(store).createFromOpportunity({ organizationId: "org-a", opportunityId: "opp-1", title: "Lead", priority: "HIGH", contactId: "contact-1", suggestionContent: "Retornar", policy })).resolves.toBe(existing);
    expect(store.create).not.toHaveBeenCalled();
  });
});
