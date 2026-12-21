import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

const runbook = "docs/runbooks/privacy-requests.md";

describe("privacy request operational contract", () => {
  it("documents the complete lifecycle and safety controls", async () => {
    const markdown = await readFile(runbook, "utf8");
    for (const section of ["## Fluxo", "## Retenção e legal hold", "## Auditoria", "## Rollback e falhas", "## Variáveis e pré-requisitos"]) {
      expect(markdown).toContain(section);
    }
    for (const term of ["organizationId", "requestKey", "QUEUED", "RETAINED_LEGAL_HOLD", "COMPLETED", "completedAt", "policyVersion", "idempotente", "UTC"]) {
      expect(markdown).toContain(term);
    }
  });

  it("requires tenant-scoped retention, audit minimization, and rollback evidence", async () => {
    const markdown = await readFile(runbook, "utf8");
    expect(markdown).toContain("anonimiza somente registros expirados da organização solicitante");
    expect(markdown).toContain("Não registrar `body`, `content`, `email`, `phone`, `payload`, `token`");
    expect(markdown).toContain("preservar evidências");
    expect(markdown).toContain("contagens por organização");
    expect(markdown).toContain("[`backup-restore.md`](./backup-restore.md)");
    expect(markdown).toContain("[`release-command.md`](./release-command.md)");
  });

  it("declares only supported environment variables and keeps integration smoke opt-in", async () => {
    const markdown = await readFile(runbook, "utf8");
    expect(markdown).toContain("`DATABASE_URL`");
    expect(markdown).toContain("`REDIS_URL`");
    expect(markdown).toContain("`TEST_DATABASE_URL`");
    expect(markdown).toContain("`SMOKE_API_BASE_URL`/`SMOKE_WEB_BASE_URL`");
    expect(markdown).toContain("não criar segredo ou dado real");
  });
});
