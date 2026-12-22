import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const runbookPath = resolve(process.cwd(), "docs/runbooks/support-ops.md");

describe("beta support operations contract", () => {
  it("defines read-only tenant diagnosis and integration status", async () => {
    const runbook = await readFile(runbookPath, "utf8");

    expect(runbook).toContain("Diagnóstico é somente leitura");
    expect(runbook).toContain("cross-tenant-incident.md");
    expect(runbook).toContain("Meta/WhatsApp");
    expect(runbook).toContain("Mercado Pago");
    expect(runbook).toContain("OpenAI/worker");
    expect(runbook).toContain("Redis/filas");
  });

  it("requires redacted evidence without PII or secrets", async () => {
    const runbook = await readFile(runbookPath, "utf8");

    expect(runbook).toContain("Exportação de evidências redigidas");
    expect(runbook).toContain("remover segredos, cookies, tokens");
    expect(runbook).toContain("e-mails, telefones, conteúdo");
    expect(runbook).toContain("Não registrar tokens");
    expect(runbook).toContain("hash do artefato");
  });

  it("documents escalation for security and operational incidents", async () => {
    const runbook = await readFile(runbookPath, "utf8");

    expect(runbook).toContain("Severidade 1");
    expect(runbook).toContain("Severidade 2");
    expect(runbook).toContain("Severidade 3");
    expect(runbook).toContain("suspeita de cross-tenant");
    expect(runbook).toContain("plano de rollback");
  });

  it("forbids destructive or authorization bypass actions", async () => {
    const runbook = await readFile(runbookPath, "utf8");

    expect(runbook).toContain("Não excluir dados");
    expect(runbook).toContain("não reprocessar fila");
    expect(runbook).toContain("não disparar mensagens");
    expect(runbook).toContain("não deve contornar rate limits");
    expect(runbook).toContain("não houver certeza sobre tenant");
  });
});
