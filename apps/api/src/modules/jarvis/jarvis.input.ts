import { BadRequestException } from "@nestjs/common";

const MAX_TEXT = 500;
const MAX_LONG_TEXT = 4_000;
const MAX_ID = 120;
const forbiddenKeys = new Set(["__proto__", "prototype", "constructor", "organizationId", "actorId", "userId"]);

function object(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new BadRequestException("Request body must be an object");
  const value = body as Record<string, unknown>;
  for (const key of Object.keys(value)) if (forbiddenKeys.has(key)) throw new BadRequestException(`Field ${key} is not allowed`);
  return value;
}
function keys(value: Record<string, unknown>, allowed: readonly string[]) {
  const accepted = new Set(allowed);
  for (const key of Object.keys(value)) if (!accepted.has(key)) throw new BadRequestException(`Unknown field: ${key}`);
}
function text(value: unknown, field: string, max = MAX_TEXT, required = false): string | undefined {
  if (value === undefined && !required) return undefined;
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new BadRequestException(`${field} must be a non-empty string with at most ${max} characters`);
  return value.trim();
}
function enumValue<T extends string>(value: unknown, field: string, allowed: readonly T[]): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) throw new BadRequestException(`${field} is invalid`);
  return value as T;
}
function isoDate(value: unknown, field: string, required = true): Date | undefined {
  if (value === undefined && !required) return undefined;
  if (typeof value !== "string" || value.length > 80) throw new BadRequestException(`${field} must be an ISO date`);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new BadRequestException(`${field} must be a valid date`);
  return date;
}
function id(value: unknown, field: string): string { return text(value, field, MAX_ID, true)!; }

export function validateTaskBody(body: unknown) {
  const value = object(body); keys(value, ["opportunityId", "title", "priority", "contactId", "suggestionContent", "policy", "knownValue"]);
  return { opportunityId: id(value.opportunityId, "opportunityId"), title: text(value.title, "title", MAX_TEXT, true), priority: enumValue(value.priority, "priority", ["URGENT", "HIGH", "MEDIUM", "LOW"] as const), contactId: id(value.contactId, "contactId"), suggestionContent: text(value.suggestionContent, "suggestionContent", MAX_LONG_TEXT, true), policy: value.policy, ...(value.knownValue === undefined ? {} : { knownValue: typeof value.knownValue === "number" && Number.isFinite(value.knownValue) && value.knownValue >= 0 ? value.knownValue : (() => { throw new BadRequestException("knownValue must be a non-negative number"); })() }) };
}
export function validateCalendarBody(body: unknown) {
  const value = object(body); keys(value, ["taskId", "title", "description", "startDate", "endDate", "assigneeId", "location", "meetingLink"]);
  const startDate = isoDate(value.startDate, "startDate")!; const endDate = isoDate(value.endDate, "endDate")!;
  if (endDate <= startDate) throw new BadRequestException("endDate must be after startDate");
  return { title: text(value.title, "title", MAX_TEXT, true), description: text(value.description, "description", MAX_LONG_TEXT), taskId: value.taskId === undefined ? undefined : id(value.taskId, "taskId"), startDate, endDate, assigneeId: value.assigneeId === undefined ? undefined : id(value.assigneeId, "assigneeId"), location: text(value.location, "location"), meetingLink: text(value.meetingLink, "meetingLink", 2_000) };
}
export function validateConfirmationBody(body: unknown) {
  const value = object(body); keys(value, ["actionType", "targetId", "targetType", "metadata"]);
  if (value.metadata !== undefined && (!value.metadata || typeof value.metadata !== "object" || Array.isArray(value.metadata) || JSON.stringify(value.metadata).length > MAX_LONG_TEXT)) throw new BadRequestException("metadata is invalid or too large");
  return { actionType: enumValue(value.actionType, "actionType", ["DELETE", "APPROVE_HIGH_VALUE", "DELETE_OPPORTUNITY", "DELETE_CONVERSATION"] as const), targetId: id(value.targetId, "targetId"), targetType: id(value.targetType, "targetType"), ...(value.metadata === undefined ? {} : { metadata: value.metadata as Record<string, unknown> }) };
}
export function validateDecisionBody(body: unknown) { const value = object(body); keys(value, ["decision", "reason"]); return { decision: enumValue(value.decision, "decision", ["APPROVE", "REJECT"] as const), ...(value.reason === undefined ? {} : { reason: text(value.reason, "reason", MAX_LONG_TEXT) }) }; }
export function validateCallBody(body: unknown) { const value = object(body); keys(value, ["phoneNumber", "direction", "status", "duration", "transcription", "externalCallId", "occurredAt"]); const phoneNumber = text(value.phoneNumber, "phoneNumber", 40, true)!; if (!/^[+0-9()\- .]{7,40}$/.test(phoneNumber)) throw new BadRequestException("phoneNumber is invalid"); const duration = value.duration === undefined ? undefined : typeof value.duration === "number" && Number.isInteger(value.duration) && value.duration >= 0 && value.duration <= 86_400 ? value.duration : (() => { throw new BadRequestException("duration is invalid"); })(); return { phoneNumber, direction: enumValue(value.direction, "direction", ["INBOUND", "OUTBOUND"] as const), status: enumValue(value.status, "status", ["RINGING", "ANSWERED", "COMPLETED", "FAILED", "BUSY", "ON_HOLD", "TRANSFERRING"] as const), ...(duration === undefined ? {} : { duration }), transcription: value.transcription === undefined ? undefined : text(value.transcription, "transcription", MAX_LONG_TEXT), externalCallId: value.externalCallId === undefined ? undefined : id(value.externalCallId, "externalCallId"), occurredAt: isoDate(value.occurredAt, "occurredAt", false) ?? new Date() }; }
export function validateCallCommandBody(body: unknown) { const value = object(body); keys(value, ["command", "notes", "transferTo", "confirmationId"]); const command = enumValue(value.command, "command", ["HOLD", "UNHOLD", "MUTE", "UNMUTE", "TRANSFER", "HANGUP", "NOTES"] as const); const transferTo = value.transferTo === undefined ? undefined : text(value.transferTo, "transferTo", 40); const confirmationId = value.confirmationId === undefined ? undefined : id(value.confirmationId, "confirmationId"); if (command === "TRANSFER" && !transferTo) throw new BadRequestException("transferTo is required for TRANSFER"); return { command, ...(value.notes === undefined ? {} : { notes: text(value.notes, "notes", MAX_TEXT) }), ...(transferTo ? { transferTo } : {}), ...(confirmationId ? { confirmationId } : {}) }; }
export function validateFailureReportBody(body: unknown) { const value = object(body); keys(value, ["operation", "code", "retryable", "metadata"]); if (value.retryable !== undefined && typeof value.retryable !== "boolean") throw new BadRequestException("retryable must be a boolean"); if (value.metadata !== undefined && (!value.metadata || typeof value.metadata !== "object" || Array.isArray(value.metadata) || JSON.stringify(value.metadata).length > MAX_LONG_TEXT)) throw new BadRequestException("metadata is invalid or too large"); const operation = text(value.operation, "operation", 80, true)!; const code = value.code === undefined ? undefined : text(value.code, "code", 80, true); return { operation, ...(code === undefined ? {} : { code }), ...(value.retryable === undefined ? {} : { retryable: value.retryable }), ...(value.metadata === undefined ? {} : { metadata: value.metadata as Record<string, unknown> }) }; }
export function validateId(value: unknown, field: string) { return id(value, field); }
