# Tenant isolation security test matrix

This matrix is the harness contract for `team/security-tenant-isolation`. It
defines the minimum checks required before enabling autonomous JARVIS actions.

## Executable baseline

`apps/api/test/security-tenant-harness.spec.ts` is the fast, deterministic
baseline. It checks the authorization policy without a database or network:

| Area | Covered assertion |
| --- | --- |
| Role matrix | Every supported role is evaluated against every authorization action. |
| Same-tenant access | A resource in the session organization is allowed only for an authorized role. |
| Cross-tenant access | A resource from another organization always returns `tenant_mismatch`, even for `OWNER`. |
| Fail-closed behavior | `require()` throws for both tenant mismatch and insufficient role. |

Run it with:

```powershell
pnpm --filter @saas-lead/api test -- test/security-tenant-harness.spec.ts
```

## Required expansion gates

The unit matrix is not a substitute for endpoint and database isolation. The
following gates must be added before the security block is considered ready:

| Gate | Required scenarios | Evidence |
| --- | --- | --- |
| HTTP boundary | Session A attempts body, query, header and path tenant B. | 401/403/404 contract and zero side effects. |
| CRUD boundary | A lists, reads, updates and deletes IDs belonging to B. | No B data returned or modified. |
| RBAC boundary | `AGENT` attempts settings, WhatsApp, billing and JARVIS mutations. | 403 and no provider/database call. |
| Persistence boundary | Prisma relations connect records only within one organization. | Cross-tenant relation rejected or impossible by constraint. |
| Concurrency boundary | Two organizations race to connect the same external WhatsApp identity. | Original owner remains unchanged; loser receives conflict. |
| Session lifecycle | Expired, revoked and membership-suspended sessions retry every sensitive route. | Consistent 401; no partial mutation. |
| Job boundary | A job payload is replayed or has a forged organization ID. | Tenant is re-derived and the job is rejected safely. |
| Privacy boundary | A requests export/delete using B identifiers. | No B data is exported/deleted; audit is tenant-scoped. |

## Test data rules

- Every integration test creates two organizations with equivalent records.
- IDs from both organizations are intentionally mixed in requests.
- Assertions verify response data *and* absence of side effects.
- Tests must not print cookies, session tokens, phone numbers or message bodies.
- Cleanup must run even when an assertion fails.

## Current gaps

This harness intentionally does not claim the following are complete:

1. Prisma composite tenant constraints for all cross-entity relations.
2. HTTP contract coverage for every sensitive controller.
3. Concurrent WhatsApp ownership protection.
4. Persistent call/outbound stores and replay-safe jobs.
5. End-to-end browser coverage for tenant switching and stale sessions.

Those gaps are release blockers and must be tracked as separate tasks rather
than hidden by a passing unit matrix.
