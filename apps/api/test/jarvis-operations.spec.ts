import { describe, expect, it } from "vitest";
import { prioritizeJarvisTasks, requiresJarvisConfirmation, safeJarvisFailureReport } from "../src/modules/jarvis/jarvis-operations.js";

describe("JARVIS operational controls", () => {
  it("prioritizes urgent work and preserves oldest-first order", () => {
    const result = prioritizeJarvisTasks([
      { priority: "LOW", createdAt: "2026-12-20T00:00:00Z" },
      { priority: "URGENT", createdAt: "2026-12-22T00:00:00Z" },
      { priority: "URGENT", createdAt: "2026-12-21T00:00:00Z" },
    ]);
    expect(result.map((task) => task.priority)).toEqual(["URGENT", "URGENT", "LOW"]);
    expect(result[0]?.createdAt).toBe("2026-12-21T00:00:00Z");
  });
  it("requires confirmation for destructive and telephony-sensitive actions", () => {
    expect(requiresJarvisConfirmation("DELETE")).toBe(true);
    expect(requiresJarvisConfirmation("TRANSFER")).toBe(true);
    expect(requiresJarvisConfirmation("HOLD")).toBe(false);
  });
  it("redacts failure metadata and returns bounded operational details", () => {
    const report = safeJarvisFailureReport({ operation: "send-call", metadata: { accessToken: "secret", email: "person@example.com", attempt: 2 }, retryable: true });
    expect(report).toMatchObject({ operation: "send-call", retryable: true });
    expect(JSON.stringify(report)).not.toContain("secret");
    expect(JSON.stringify(report)).not.toContain("person@example.com");
  });
  it("keeps equal-priority tasks oldest-first", () => {
    const result = prioritizeJarvisTasks([{ id: "new", priority: "HIGH", createdAt: "2026-12-22T10:00:00Z" }, { id: "old", priority: "HIGH", createdAt: "2026-12-22T09:00:00Z" }]);
    expect(result.map((task) => task.id)).toEqual(["old", "new"]);
  });
});
