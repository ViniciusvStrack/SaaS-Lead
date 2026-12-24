import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const runbookPath = resolve(process.cwd(), "docs/runbooks/whatsapp-meta-sandbox.md");
const killSwitchPath = resolve(process.cwd(), "docs/runbooks/jarvis-whatsapp-kill-switch.md");
const replayPath = resolve(process.cwd(), "docs/runbooks/webhook-replay-response.md");

describe("WhatsApp/Meta operational contract", () => {
  it("documents a sandbox-only validation path with replay and kill-switch gates", async () => {
    const runbook = await readFile(runbookPath, "utf8");
    expect(runbook).toContain("produção é proibida");
    expect(runbook).toContain("assinatura inválida");
    expect(runbook).toContain("deduplicação");
    expect(runbook).toContain("antigo e um futuro");
    expect(runbook).toContain("retry com");
    expect(runbook).toContain("DLQ somente após");
    expect(runbook).toContain("kill switch");
    expect(runbook).toContain("tenant-scoped");
  });

  it("requires safe evidence and abort conditions", async () => {
    const runbook = await readFile(runbookPath, "utf8");
    expect(runbook).toContain("Não anexe payloads");
    expect(runbook).toContain("segredo em log");
    expect(runbook).toContain("pause o consumidor");
    expect(runbook).toMatch(/Credenciais de\r?\nsandbox devem ser revogadas/);
  });

  it("keeps the sandbox procedure linked to replay and kill-switch controls", async () => {
    const [runbook, killSwitch, replay] = await Promise.all([
      readFile(runbookPath, "utf8"),
      readFile(killSwitchPath, "utf8"),
      readFile(replayPath, "utf8"),
    ]);
    expect(runbook).toContain("webhook-replay-response.md");
    expect(killSwitch).toContain("não existem retries contornando o bloqueio");
    expect(killSwitch).toContain("Pause consumidores de forma graciosa");
    expect(replay).toContain("Reprocesse em lotes pequenos");
    expect(replay).toContain("tenant mismatch");
  });
});
