import { type RateLimitService, type RateLimitPolicyName } from "./rate-limit.service.js";
type Request = { path: string; ip?: string; headers: { cookie?: string }; user?: { organizationId?: string; id?: string; userId?: string } };
type Response = { setHeader(name: string, value: string): void; status(code: number): Response; json(body: unknown): void };
type NextFunction = () => void;
const POLICY_BY_PATH: Array<[string, RateLimitPolicyName]> = [["/auth", "auth"], ["/subscriptions", "billing"], ["/whatsapp", "whatsapp"], ["/jarvis", "jarvis"]];
export class RateLimitMiddleware {
  constructor(private readonly service: RateLimitService) {}
  use(request: Request, response: Response, next: NextFunction): void {
    const policy = POLICY_BY_PATH.find(([prefix]) => request.path.startsWith(prefix))?.[1];
    if (!policy) { next(); return; }
    const sessionToken = request.headers.cookie?.match(/(?:^|;\s*)saas_lead_session=([^;]+)/)?.[1];
    const scope = { ...(request.ip ? { ip: request.ip } : {}), ...(request.user?.organizationId ? { organizationId: request.user.organizationId } : {}), ...(request.user?.id ?? request.user?.userId ? { userId: request.user.id ?? request.user.userId } : {}), ...(sessionToken ? { sessionToken } : {}) };
    const decision = this.service.check(policy, scope);
    response.setHeader("X-RateLimit-Limit", String(decision.limit)); response.setHeader("X-RateLimit-Remaining", String(decision.remaining)); response.setHeader("X-RateLimit-Reset", String(Math.ceil(decision.resetAt / 1000)));
    if (decision.allowed) { next(); return; }
    response.setHeader("Retry-After", String(decision.retryAfterSeconds)); response.status(429).json({ error: "RATE_LIMITED", message: "Muitas solicitações. Tente novamente mais tarde." });
  }
}
