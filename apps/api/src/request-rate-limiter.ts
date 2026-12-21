type RateLimitRequest = { ip?: string; path?: string };
type RateLimitResponse = { setHeader(name: string, value: string): void; status(code: number): RateLimitResponse; end(): void };

type Bucket = { count: number; resetAt: number };

export class RequestRateLimiter {
  private readonly buckets = new Map<string, Bucket>();

  constructor(private readonly limit = 60, private readonly windowMs = 60_000) {}

  check(request: RateLimitRequest, now = Date.now()): { allowed: boolean; remaining: number; resetAt: number } {
    const key = `${request.ip ?? "unknown"}:${request.path ?? "unknown"}`;
    const current = this.buckets.get(key);
    const bucket = !current || current.resetAt <= now ? { count: 0, resetAt: now + this.windowMs } : current;
    bucket.count += 1;
    this.buckets.set(key, bucket);
    return { allowed: bucket.count <= this.limit, remaining: Math.max(0, this.limit - bucket.count), resetAt: bucket.resetAt };
  }

  middleware() {
    return (request: RateLimitRequest, response: RateLimitResponse, next: () => void) => {
      const result = this.check(request);
      response.setHeader("X-RateLimit-Limit", String(this.limit));
      response.setHeader("X-RateLimit-Remaining", String(result.remaining));
      response.setHeader("X-RateLimit-Reset", String(Math.ceil(result.resetAt / 1000)));
      if (!result.allowed) {
        response.setHeader("Retry-After", String(Math.ceil((result.resetAt - Date.now()) / 1000)));
        response.status(429).end();
        return;
      }
      next();
    };
  }
}
