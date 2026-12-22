const SENSITIVE_KEY = /(token|cookie|secret|password|credential|authorization|api[-_]?key|access[-_]?token|refresh[-_]?token|private[-_]?key|webhook[-_]?secret|session)/i;
const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const MAX_DEPTH = 5;
const MAX_ENTRIES = 50;
const MAX_STRING = 512;
const MAX_TOTAL = 8_192;

export const REDACTED = "[REDACTED]";

export function redactAuditMetadata(value: unknown): Record<string, unknown> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const sanitized = sanitize(value, 0, new Budget());
  return sanitized && typeof sanitized === "object" && !Array.isArray(sanitized) ? sanitized as Record<string, unknown> : undefined;
}

class Budget {
  used = 0;
  consume(value: unknown): unknown {
    const text = typeof value === "string" ? value : JSON.stringify(value);
    if (!text) return value;
    this.used += text.length;
    return this.used <= MAX_TOTAL ? value : REDACTED;
  }
}

function sanitize(value: unknown, depth: number, budget: Budget): unknown {
  if (depth > MAX_DEPTH) return REDACTED;
  if (typeof value === "string") return budget.consume(redactText(value.slice(0, MAX_STRING)));
  if (typeof value === "number" || typeof value === "boolean" || value === null) return budget.consume(value);
  if (Array.isArray(value)) return value.slice(0, MAX_ENTRIES).map((item) => sanitize(item, depth + 1, budget));
  if (typeof value !== "object") return REDACTED;
  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value).slice(0, MAX_ENTRIES)) {
    result[key] = SENSITIVE_KEY.test(key) ? REDACTED : sanitize(item, depth + 1, budget);
  }
  return result;
}

function redactText(value: string): string {
  return value.replace(EMAIL, REDACTED).replace(/\+?[\d\s().-]{10,24}/g, (candidate) => {
    const digits = candidate.replace(/\D/g, "");
    return digits.length >= 10 && digits.length <= 15 ? REDACTED : candidate;
  });
}
