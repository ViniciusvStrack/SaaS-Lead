import { BadRequestException } from "@nestjs/common";

export const clearReturn = {
  followUpAt: null,
  followUpAssigneeId: null,
  followUpNote: null,
  followUpVersion: { increment: 1 },
};

export function uuid(value: unknown) {
  if (typeof value !== "string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value)) {
    throw new BadRequestException("Invalid UUID");
  }
  return value.toLowerCase();
}

export function parseReturn(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new BadRequestException("Invalid return");
  }
  const { expectedVersion, complete, assigneeId, dueAt, note } = body as Record<string, unknown>;
  if (typeof expectedVersion !== "number" || !Number.isInteger(expectedVersion) ||
      expectedVersion < 0 || expectedVersion > 2147483647) {
    throw new BadRequestException("Invalid expectedVersion");
  }
  const size = Object.keys(body).length;
  if (size === 2 && complete === true) return { expectedVersion, schedule: null };
  if (size !== 4 || typeof note !== "string" || !note.trim() || note.trim().length > 300 ||
      typeof dueAt !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(dueAt)) {
    throw new BadRequestException("Invalid return details");
  }
  const date = new Date(dueAt);
  if (!(date.getTime() > Date.now()) || date.toISOString().slice(0, 19) !== dueAt.slice(0, 19)) {
    throw new BadRequestException("Expected a future UTC timestamp");
  }
  return { expectedVersion, schedule: { assigneeId: uuid(assigneeId), dueAt: date, note: note.trim() } };
}
