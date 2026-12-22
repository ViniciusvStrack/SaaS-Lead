# Comando de release e smoke pós-deploy

Este procedimento é o gate operacional para um ambiente já provisionado. Ele não cria infraestrutura, não inventa credenciais e não aprova produção sozinho. Hoje, staging continua declarado como `DECLARED_NOT_PROVISIONED`; comandos HTTP só podem ser executados depois que URLs e credenciais reais forem fornecidas.

## Pré-requisitos e variáveis

- [ ] Checkout limpo no SHA imutável do release.
- [ ] Node `>=24 <25` (preferencialmente 24.12.0) e pnpm 11.22.0.
- [ ] Staging provisionado e evidenciado; o Blueprint, sozinho, não comprova isso.
- [ ] Secret manager preenchido sem placeholders para `DATABASE_URL`, `REDIS_URL`, `META_GRAPH_API_VERSION`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN`, `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_BACK_URL`, `MERCADOPAGO_WEBHOOK_SECRET` e `MERCADOPAGO_PLAN_IDS_JSON`.
- [ ] `API_BASE_URL` configurada na web e `BILLING_PROVIDER=mercadopago`/`MERCADOPAGO_API_URL` revisados para o ambiente correto.
- [ ] Backup, plantonista, janela de mudança e SHA anterior saudável registrados no ticket.

Não copie valores secretos para este arquivo, terminal compartilhado ou evidência. Se qualquer pré-requisito estiver pendente, pare e mantenha `productionApproved=false`.

## Execução

Com Node 24 e pnpm 11.22.0, defina somente URLs de staging no ambiente local:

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

As URLs acima são exemplos e não afirmam que staging existe. Substitua-as apenas pelas URLs HTTPS confirmadas no registro do release. Sem as duas variáveis, os checks HTTP são pulados; isso não é aprovação de staging.

O smoke HTTP verifica `/`, `/site`, `/login`, `/onboarding`, `/health` e `/health/ready`. Em staging, as duas variáveis são obrigatórias.

## Decisão GO/NO-GO

Declare **GO** somente quando todos os pré-requisitos e gates tiverem evidência no
mesmo SHA: CI verde, configuração validada, `/health` e `/health/ready` aprovados,
smoke autenticado concluído, backup/restore comprovados e aprovações de
engenharia, segurança, privacidade e negócio registradas. Qualquer falha,
placeholder, serviço não provisionado ou evidência ausente é **NO-GO**.

## Gates e evidência obrigatória

- SHA imutável e saída completa dos comandos acima.
- `/health` HTTP 200 e `/health/ready` HTTP 200 com banco e Redis saudáveis.
- Login, isolamento entre dois tenants, onboarding, WhatsApp e billing testados com contas de teste.
- Backup/restore cronometrados, alertas recebidos e rollback ensaiado.
- Aprovação explícita de engenharia, segurança, privacidade e negócio.

Marque um gate somente com evidência anexada (saída, timestamp, executor e URL ou identificador). Falha em qualquer comando ou evidência ausente bloqueia o lançamento.

## Rollback

Acione rollback se houver mistura entre tenants, envio/cobrança duplicado, falha sustentada de readiness, falha de login/webhook/billing, exposição de secret/PII ou migration incompatível:

1. Registre incidente, SHA ativo e responsável; pause escrita/worker se houver risco de integridade.
2. Reimplante o último SHA saudável e confirme `/health` e `/health/ready`.
3. Não reverta migration destrutiva automaticamente; aplique migration corretiva.
4. Se necessário, restaure em banco isolado seguindo [`backup-restore.md`](backup-restore.md).
5. Reexecute o smoke, comunique o resultado e mantenha `productionApproved=false` até revisão humana.

Qualquer item pendente mantém `productionApproved=false`. Consulte [`beta-launch-checklist.md`](beta-launch-checklist.md) para o fluxo de beta e [`final-release-checklist.md`](final-release-checklist.md) para produção.
