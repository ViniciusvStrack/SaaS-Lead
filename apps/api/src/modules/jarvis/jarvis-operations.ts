import { redactAuditMetadata } from "../audit/audit-redaction.js";

const priorityWeight: Record<string, number> = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };

export function prioritizeJarvisTasks<T extends { priority?: string; createdAt?: Date | string }>(tasks: readonly T[]): T[] {
  return [...tasks].sort((left, right) => {
    const priority = (priorityWeight[right.priority ?? "LOW"] ?? 0) - (priorityWeight[left.priority ?? "LOW"] ?? 0);
    if (priority !== 0) return priority;
    return new Date(left.createdAt ?? 0).getTime() - new Date(right.createdAt ?? 0).getTime();
  });
}

export const SENSITIVE_JARVIS_ACTIONS = new Set(["DELETE", "DELETE_OPPORTUNITY", "DELETE_CONVERSATION", "APPROVE_HIGH_VALUE", "TRANSFER", "HANGUP"]);

export function requiresJarvisConfirmation(action: string): boolean {
  return SENSITIVE_JARVIS_ACTIONS.has(action);
}

export interface JarvisFailureReportInput { operation: string; code?: string; retryable?: boolean; metadata?: Record<string, unknown>; }

export function safeJarvisFailureReport(input: JarvisFailureReportInput) {
  return {
    operation: input.operation.slice(0, 80),
    code: input.code?.slice(0, 80) ?? "OPERATION_FAILED",
    retryable: input.retryable === true,
    ...(input.metadata ? { metadata: redactAuditMetadata(input.metadata) } : {}),
  };
}
