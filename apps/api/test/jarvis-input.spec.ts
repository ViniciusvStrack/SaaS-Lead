import { describe, expect, it } from "vitest";
import { validateCallBody, validateCallCommandBody, validateCalendarBody, validateConfirmationBody, validateDecisionBody, validateFailureReportBody } from "../src/modules/jarvis/jarvis.input.js";

describe("JARVIS input hardening", () => {
  it("validates failure reports without manufacturing optional fields", () => {
    expect(validateFailureReportBody({ operation: "provider.timeout" })).toEqual({ operation: "provider.timeout" });
    expect(() => validateFailureReportBody({ operation: "x", retryable: "yes" })).toThrow();
  });
  it("rejects unknown and tenant-spoofing fields", () => {
    expect(() => validateConfirmationBody({ actionType: "DELETE", targetId: "x", targetType: "record", organizationId: "other" })).toThrow();
    expect(() => validateCallBody({ phoneNumber: "+5511999999999", direction: "INBOUND", status: "RINGING", injected: true })).toThrow();
    expect(() => validateCallBody({ phoneNumber: "+5511999999999", direction: "INBOUND", status: "RINGING", constructor: "x" })).toThrow();
  });
  it("enforces bounded text, metadata and numeric limits", () => {
    expect(() => validateConfirmationBody({ actionType: "DELETE", targetId: "x", targetType: "record", metadata: { large: "x".repeat(4_001) } })).toThrow();
    expect(() => validateCallBody({ phoneNumber: "+5511999999999", direction: "INBOUND", status: "RINGING", duration: 86_401 })).toThrow();
    expect(() => validateDecisionBody({ decision: "APPROVE", reason: "x".repeat(4_001) })).toThrow();
  });
  it("validates calendar dates and rejects inverted intervals", () => {
    expect(() => validateCalendarBody({ title: "x", startDate: "not-date", endDate: "2026-12-22T11:00:00Z" })).toThrow();
    expect(() => validateCalendarBody({ title: "x", startDate: "2026-12-22T12:00:00Z", endDate: "2026-12-22T11:00:00Z" })).toThrow();
  });
  it("only accepts the supported call commands and transfer destination", () => {
    expect(() => validateCallCommandBody({ command: "DELETE" })).toThrow();
    expect(() => validateCallCommandBody({ command: "TRANSFER" })).toThrow();
    expect(validateCallCommandBody({ command: "TRANSFER", transferTo: "+5511999999999" })).toMatchObject({ command: "TRANSFER" });
  });
  it("normalizes valid values and dates for the controller", () => {
    const call = validateCallBody({ phoneNumber: " +5511999999999 ", direction: "OUTBOUND", status: "RINGING", occurredAt: "2026-12-22T10:00:00Z" });
    expect(call.phoneNumber).toBe("+5511999999999");
    expect(call.occurredAt).toBeInstanceOf(Date);
    expect(validateDecisionBody({ decision: "REJECT", reason: "manual review" })).toEqual({ decision: "REJECT", reason: "manual review" });
  });
});
