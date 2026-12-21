# Checklist operacional do beta controlado

Este checklist é uma sequência para um beta de 3–5 empresas do mesmo nicho. Ele não declara staging, credenciais, backup, alertas ou integrações prontas. O estado conhecido permanece `infra/deploy/staging.contract.json` = `DECLARED_NOT_PROVISIONED` e `productionApproved=false`.

## 1. Donos e escopo

- [ ] Registrar SHA imutável, janela de mudança, executor do deploy e plantonista.
- [ ] Selecionar 3–5 empresas, consentimento e dados de teste anonimizados; não importar dados reais antes do gate de privacidade.
- [ ] Definir canal de feedback semanal, métricas e critério de pausa.
- [ ] Confirmar que `SaaS-Lead-integration/` não faz parte do release.

## 2. Pré-requisitos de ambiente

- [ ] Validar Blueprint com Render CLI e anexar a saída.
- [ ] Provisionar web, API, worker, PostgreSQL e Redis/Key Value; anexar URLs e prova de saúde. O contrato não é essa prova.
- [ ] Usar Node `>=24 <25` e pnpm 11.22.0 no checkout limpo.
- [ ] Cadastrar no secret manager, sem valores no Git ou logs: `DATABASE_URL`, `REDIS_URL`, `META_GRAPH_API_VERSION`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN`, `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_BACK_URL`, `MERCADOPAGO_WEBHOOK_SECRET` e `MERCADOPAGO_PLAN_IDS_JSON`.
- [ ] Conferir `API_BASE_URL`, `BILLING_PROVIDER=mercadopago` e `MERCADOPAGO_API_URL` no ambiente correto; eliminar placeholders.
- [ ] Confirmar migrations compatíveis, backup identificável e restore medido em ambiente isolado.

## 3. Gates técnicos antes de convidar clientes

- [ ] `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:system` e `git diff --check` passam no Node suportado.
- [ ] `/health` retorna 200 e `/health/ready` retorna 200 com banco e Redis saudáveis.
- [ ] Login/sessão, onboarding, dashboard e isolamento negativo entre dois tenants passam no smoke.
- [ ] Meta: challenge, assinatura, idempotência e mensagem de teste controlada.
- [ ] Worker: filas persistentes, retry/dead-letter e ausência de efeitos duplicados comprovados.
- [ ] Mercado Pago: checkout de teste, webhook assinado/deduplicado e entitlement atualizado sem dados de cliente.
- [ ] Logs, métricas e alertas chegam ao plantonista sem secrets ou PII.
- [ ] Segurança, privacidade/LGPD e contratos revisados por responsáveis.

Qualquer falha mantém o beta bloqueado e `productionApproved=false`.

## 4. Execução do beta

- [ ] Fazer onboarding de uma empresa piloto e registrar organização, plano, número de teste e consentimento sem expor identificadores no relatório.
- [ ] Observar ingestão, análise, oportunidade, follow-up aprovado e reconciliação.
- [ ] Medir leads recebidos/analisados, oportunidades, tempo até follow-up, falsos positivos, custo de IA e incidentes por organização.
- [ ] Repetir o ciclo gradualmente; pausar novas entradas após qualquer P0/P1, mistura de tenants, cobrança/envio duplicado ou perda de dados.
- [ ] Fazer revisão semanal e registrar disposição de pagamento, casos de sucesso e pendências, sem transformar hipótese comercial em aprovação técnica.

## 5. Rollback e encerramento

1. Registrar incidente, SHA, horário e impacto; pausar escrita/worker se houver risco de integridade.
2. Reimplantar o último SHA saudável e verificar `/health` e `/health/ready`.
3. Não reverter migration destrutiva automaticamente; usar migration corretiva.
4. Restaurar backup em banco isolado quando necessário, seguindo [`backup-restore.md`](backup-restore.md).
5. Reexecutar o smoke e comunicar a decisão; manter `productionApproved=false` até revisão humana.

Antes de encerrar o beta, anexar resultados, evidências dos gates, incidentes, custos e decisão de continuar, pausar ou retornar ao desenvolvimento. Consulte [`release-command.md`](release-command.md) e [`final-release-checklist.md`](final-release-checklist.md).
