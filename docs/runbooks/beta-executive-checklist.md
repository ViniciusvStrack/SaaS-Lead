# Checklist executivo de lançamento beta

Este é o checklist operacional resumido para decidir se o beta controlado pode
começar. Ele não aprova produção: `productionApproved=false` até o checklist
final de produção estar concluído.

## Como usar

1. Fixe o SHA candidato e registre responsável, plantonista, janela e ambiente.
2. Para cada item, anexe evidência: saída de comando, link do CI, screenshot
   sem segredos/PII ou registro do teste.
3. Marque `PASS`, `FAIL` ou `N/A` com justificativa. Item sem evidência é `FAIL`.
4. Qualquer bloqueador mantém a decisão em `NO-GO`.

## Gate 0 — decisão e escopo

- [ ] `PASS` SHA imutável registrado e checkout limpo confirmado.
- [ ] `PASS` branch/PR, commits e revisão humana identificados.
- [ ] `PASS` 3–5 empresas piloto selecionadas, consentimento e escopo registrados.
- [ ] `PASS` `SaaS-Lead-integration/` excluída do release.
- [ ] `PASS` canal de suporte, plantonista e janela de atendimento definidos.

## Gate 1 — ambiente e configuração

- [ ] `PASS` Node `>=24 <25` e pnpm 11.22.0 confirmados.
- [ ] `PASS` `pnpm config:check:staging` passou sem placeholders.
- [ ] `PASS` API, web, worker, PostgreSQL e Redis estão provisionados.
- [ ] `PASS` `DATABASE_URL`, `REDIS_URL`, Meta, Mercado Pago, sessão e URLs
      pertencem ao staging e estão somente no secret manager.
- [ ] `PASS` migrations aplicadas e backup identificável criado.

## Gate 2 — CI e qualidade

- [ ] `PASS` Quality Gate verde no mesmo SHA.
- [ ] `PASS` CI verde no mesmo SHA: lint, typecheck, testes, build e system tests.
- [ ] `PASS` secret scan e `git diff --check` aprovados.
- [ ] `PASS` dependências instaladas com `--frozen-lockfile`.

## Gate 3 — smoke e segurança

- [ ] `PASS` `/health` responde 200.
- [ ] `PASS` `/health/ready` responde 200 com banco e Redis saudáveis.
- [ ] `PASS` login, sessão expirada e logout foram verificados.
- [ ] `PASS` isolamento negativo entre dois tenants foi comprovado.
- [ ] `PASS` onboarding, dashboard, configurações e WhatsApp funcionam em
      desktop e mobile.
- [ ] `PASS` logs, métricas e alertas não expõem secrets, tokens ou PII.
- [ ] `PASS` revisão de segurança, privacidade/LGPD e acessibilidade registrada.

## Gate 4 — integrações críticas

- [ ] `PASS` Meta: challenge, assinatura, deduplicação e mensagem controlada.
- [ ] `PASS` Mercado Pago: checkout sandbox, assinatura, replay e eventos fora
      de ordem verificados.
- [ ] `PASS` worker: retry, dead-letter, shutdown e idempotência comprovados.
- [ ] `PASS` outbound exige confirmação e reconcilia status sem duplicação.

## Gate 5 — operação e suporte

- [ ] `PASS` rollback para SHA saudável foi ensaiado ou evidência equivalente
      foi anexada.
- [ ] `PASS` restore de backup foi executado em ambiente isolado e cronometrado.
- [ ] `PASS` runbooks de incidente, credenciais, kill switch, replay e rollback
      estão acessíveis ao plantonista.
- [ ] `PASS` limites de IA, WhatsApp, telefonia e billing estão definidos por
      organização.
- [ ] `PASS` canal de suporte, SLA beta e formulário de feedback testados.

## Decisão

### GO beta

Somente quando todos os gates 0–5 estiverem `PASS`, sem incidente P0/P1 aberto,
sem placeholder, sem falha de isolamento e com responsáveis confirmados.

### NO-GO

Escolha `NO-GO` se houver qualquer falha em autenticação, autorização,
isolamento, cobrança, envio de mensagem, persistência, backup/restore,
observabilidade, segredo/PII, CI ou suporte. Registre o bloqueador, responsável,
prazo e próxima evidência esperada; não convide empresas até a nova decisão.

## Registro da decisão

```text
SHA:
Ambiente:
Data/hora UTC:
Executor:
Plantonista:
Decisão: GO | NO-GO
Bloqueadores:
Links/evidências:
Próxima revisão:
```

Referências: [`beta-launch-checklist.md`](beta-launch-checklist.md),
[`final-release-checklist.md`](final-release-checklist.md),
[`production-gates.md`](production-gates.md),
[`staging-smoke.md`](staging-smoke.md),
[`environment-configuration.md`](environment-configuration.md).
