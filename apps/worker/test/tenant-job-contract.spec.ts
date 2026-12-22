import { describe, expect, it, vi } from "vitest";
import { deterministicTenantJobId, requireTenantId } from "../src/tenant-job-contract.js";
import { GenerateSuggestionProcessor } from "../src/processors/generate-suggestion.processor.js";

describe("tenant-scoped worker job contracts", () => {
  it("rejects missing, blank, and padded tenant identities", () => {
    for (const value of [undefined, "", "   ", " org-a"]) {
      expect(() => requireTenantId(value)).toThrow("tenant identity is required");
    }
    expect(requireTenantId("org-a")).toBe("org-a");
  });

  it("creates a stable, tenant-isolated idempotency key", () => {
    const first = deterministicTenantJobId("conversation.analyze", "org-a", "webhook-1");
    expect(first).toBe(deterministicTenantJobId("conversation.analyze", "org-a", "webhook-1"));
    expect(first).not.toBe(deterministicTenantJobId("conversation.analyze", "org-b", "webhook-1"));
  });

  it("fails closed before invoking suggestion generation without tenant identity", async () => {
    const generator = { generate: vi.fn() };
    const processor = new GenerateSuggestionProcessor(generator);
    await expect(processor.process({ organizationId: "", opportunityId: "opp-1" })).rejects.toThrow();
    expect(generator.generate).not.toHaveBeenCalled();
  });

  it("does not invoke suggestion generation for an invalid opportunity identity", async () => {
    const generator = { generate: vi.fn() };
    const processor = new GenerateSuggestionProcessor(generator);
    await expect(processor.process({ organizationId: "org-a", opportunityId: " opp-1" })).rejects.toThrow("Invalid opportunityId");
    expect(generator.generate).not.toHaveBeenCalled();
  });
});
