import { createHash } from "node:crypto";

export type RateLimitScope = { ip?: string; organizationId?: string; userId?: string; sessionToken?: string };
export type RateLimitDecision = { allowed: boolean; limit: number; remaining: number; resetAt: number; retryAfterSeconds: number };
type Bucket = { count: number; resetAt: number };
export const RATE_LIMIT_POLICIES = { auth: { limit: 12, windowMs: 60_000 }, billing: { limit: 20, windowMs: 60_000 }, whatsapp: { limit: 30, windowMs: 60_000 }, jarvis: { limit: 60, windowMs: 60_000 } } as const;
export type RateLimitPolicyName = keyof typeof RATE_LIMIT_POLICIES;

export class RateLimitService {
  private readonly buckets = new Map<string, Bucket>();
  check(policyName: RateLimitPolicyName, scope: RateLimitScope, now = Date.now()): RateLimitDecision {
    const policy = RATE_LIMIT_POLICIES[policyName];
    const token = scope.sessionToken ? createHash("sha256").update(scope.sessionToken).digest("hex") : "anonymous";
    const key = [policyName, scope.organizationId ?? "unknown-org", scope.userId ?? token, scope.ip ?? "unknown-ip"].join(":");
    const current = this.buckets.get(key);
    const bucket = !current || current.resetAt <= now ? { count: 0, resetAt: now + policy.windowMs } : current;
    bucket.count += 1;
    this.buckets.set(key, bucket);
    return { allowed: bucket.count <= policy.limit, limit: policy.limit, remaining: Math.max(0, policy.limit - bucket.count), resetAt: bucket.resetAt, retryAfterSeconds: Math.max(0, Math.ceil((bucket.resetAt - now) / 1000)) };
  }
  reset(): void { this.buckets.clear(); }
}
