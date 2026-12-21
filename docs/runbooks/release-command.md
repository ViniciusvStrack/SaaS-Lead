# Comando de release e smoke pós-deploy

Este procedimento é o gate final para um ambiente já provisionado. Ele não cria
infraestrutura, não provisiona staging, não configura credenciais e não aprova
produção sozinho. O estado local não comprova que staging, banco, Redis ou
credenciais estejam prontos.

## Execução

Com Node 24 e pnpm 11.22.0, defina as URLs reais do ambiente-alvo em uma sessão
local (nunca commite os valores). Para um beta, use URLs de staging somente se
elas tiverem sido provisionadas e entregues pelo responsável de infraestrutura:

```powershell
$env:SMOKE_WEB_BASE_URL = "https://staging.example.com"
$env:SMOKE_API_BASE_URL = "https://api-staging.example.com"
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm test:system
git diff --check
```

Antes do comando, confirme no secret manager do ambiente (sem colar valores
secretos neste registro) as variáveis exigidas pela API/worker: `NODE_ENV`,
`DATABASE_URL`, `REDIS_URL`, `META_GRAPH_API_VERSION`, `META_APP_SECRET`,
`META_WEBHOOK_VERIFY_TOKEN`, `MERCADOPAGO_ACCESS_TOKEN`,
`MERCADOPAGO_API_URL`, `MERCADOPAGO_BACK_URL`,
`MERCADOPAGO_WEBHOOK_SECRET` e `MERCADOPAGO_PLAN_IDS_JSON`. A web precisa de
`API_BASE_URL`. Os placeholders de `.env.example` não são configuração válida.

## Gates de execução

Marque cada gate com responsável, data/hora, SHA e evidência. Se um gate falhar,
pare; não declare o beta liberado.

- [ ] SHA imutável identificado e CI verde.
- [ ] Ambiente-alvo, domínio, responsáveis e janela de mudança registrados.
- [ ] Variáveis acima cadastradas sem placeholders; nenhum segredo aparece em
      diff, artefato ou log.
- [ ] Migrations compatíveis executadas após backup identificado.
- [ ] `/health` retorna HTTP 200 e `/health/ready` retorna HTTP 200 com banco e
      Redis saudáveis.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:system` e
      `git diff --check` passaram na versão de Node/pnpm suportada.
- [ ] Smoke controlado de login, isolamento entre tenants, onboarding, WhatsApp,
      filas/worker e billing concluído sem dados de cliente.
- [ ] Restore em ambiente isolado foi executado e cronometrado; alertas e
      responsável de plantão foram confirmados.
- [ ] Aprovação explícita de engenharia, segurança, privacidade e negócio.

Enquanto qualquer item estiver pendente, mantenha `productionApproved=false`.

O smoke HTTP verifica `/`, `/site`, `/login`, `/onboarding`, `/health` e
`/health/ready`. Sem as duas variáveis, os checks HTTP ficam pulados para que a
suíte local permaneça determinística; em staging elas são obrigatórias.

## Evidência obrigatória

- SHA imutável e saída completa dos comandos acima.
- `/health` HTTP 200.
- `/health/ready` HTTP 200 com banco e Redis saudáveis.
- Login, isolamento entre dois tenants, onboarding, WhatsApp e billing testados
  com contas de teste.
- Backup e restore cronometrados, alertas recebidos e rollback ensaiado.
- Aprovação explícita de engenharia, segurança, privacidade e negócio.

Qualquer item pendente mantém `productionApproved: false`. Consulte
`final-release-checklist.md` para o checklist completo.

## Rollback

Inicie rollback ou manutenção diante de mistura entre tenants, envio/cobrança
duplicados, falha sustentada de readiness, falha do fluxo crítico, exposição de
segredo/PII ou migration incompatível. Registre incidente, SHA, horário e
responsável; pause escrita/worker se houver risco; reimplante o último SHA
saudável e repita health/readiness e o smoke. Não reverta migration destrutiva
automaticamente: aplique migration corretiva compatível. Se necessário, restaure
em banco isolado seguindo `backup-restore.md`. Mantenha
`productionApproved=false` até revisão.
