# Blueprint do time de engenharia — SaaS Lead

Este é o mapa de execução para transformar o SaaS Lead em uma plataforma operacional de receita com IA. Cada branch representa uma pessoa especialista responsável por um resultado verificável. Nenhuma branch deve misturar domínios não relacionados.

## Princípios de execução

- O agente atua como dono técnico da branch, mas não como dono dos dados do cliente.
- Toda alteração precisa de testes, diff review, evidência e commit rastreável.
- Nenhuma ação externa da IA ocorre sem política, permissão, idempotência e auditoria.
- A branch só pode ser integrada depois de typecheck, lint, testes direcionados, testes de segurança e smoke test.
- O produto deve ser melhor que um chatbot: precisa detectar, decidir, explicar, executar e provar.

## Branches especializadas

### Segurança e confiança

#### `team/security-tenant-isolation`
Responsável: engenheiro de segurança multi-tenant.

Escopo: garantir que toda query, fila, cache, webhook, relatório e arquivo tenha `organizationId` obrigatório e impossível de ser forjado pelo cliente.

Entrega: matriz de isolamento, guardas, testes cross-tenant, testes de headers forjados, revisão de repositórios Prisma e checklist de segurança.

#### `team/security-agent-governance`
Responsável: engenheiro de governança de agentes.

Escopo: políticas de ferramentas, aprovação humana, limites de autonomia, prompt injection, allowlist de ações e auditoria imutável.

Entrega: action registry, policy decision log, kill switch por organização, limites por risco e testes de abuso.

#### `team/security-privacy-lgpd`
Responsável: engenheiro de privacidade e proteção de dados.

Escopo: consentimento, retenção, exportação, exclusão, mascaramento de PII, logs seguros e trilhas de auditoria.

Entrega: contratos LGPD, privacy center, runbooks de incidente e testes de eliminação/isolamento.

### Inteligência e experiência JARVIS

#### `team/jarvis-decision-engine`
Responsável: engenheiro de decisão e avaliação de IA.

Escopo: scoring de oportunidades, risco operacional, próxima ação, confiança, explicabilidade e fallback determinístico.

Entrega: motor híbrido regras + IA, schemas estruturados, eval set, métricas de precisão e testes contra alucinação.

#### `team/jarvis-executive-briefing`
Responsável: product engineer do briefing executivo.

Escopo: briefing matinal, resumo de risco, tarefas, valor em risco e plano de ação personalizado por empresa.

Entrega: geração persistente, histórico, preferências do dono, prioridade explicável e telas de revisão.

#### `team/jarvis-voice-operations`
Responsável: engenheiro de voz e telefonia.

Escopo: ligação proativa, transcrição, interrupção, confirmação de comando, transferência humana, gravação e resumo pós-call.

Entrega: provider real, state machine de chamada, idempotência, testes de transcrição e fallback para humano.

#### `team/jarvis-command-center`
Responsável: engenheiro de operações do painel.

Escopo: tarefas, agenda, aprovações, chamadas, auditoria, indicadores e atualização em tempo real.

Entrega: painel responsivo, estados de loading/erro/vazio, ações reversíveis e histórico operacional.

### Integrações e receita

#### `team/whatsapp-reliability`
Responsável: engenheiro de integração Meta/WhatsApp.

Escopo: webhook real, verificação, normalização, mídia, status, outbound, retry e reconciliação.

Entrega: pipeline idempotente, dead-letter queue, observabilidade e testes de payloads oficiais e inválidos.

#### `team/billing-mercadopago`
Responsável: engenheiro de pagamentos.

Escopo: planos, checkout, assinatura, webhooks, replay protection, conciliação e limites de uso.

Entrega: fluxo financeiro completo, entitlements, estados de cobrança e testes de duplicação/concorrência.

#### `team/integrations-connectors`
Responsável: engenheiro de conectores.

Escopo: calendário, e-mail, CRM, Slack/Teams e conectores futuros com contratos uniformes.

Entrega: adapter SDK, health por conexão, refresh de credencial, retry e tela de conexão.

### Plataforma e lançamento

#### `team/platform-observability`
Responsável: engenheiro de plataforma.

Escopo: logs estruturados, métricas, tracing, health/readiness, alertas, custos e auditoria técnica.

Entrega: dashboards operacionais, SLOs, correlação de request/job/call e runbook de incidentes.

#### `team/platform-resilience`
Responsável: engenheiro de confiabilidade.

Escopo: filas, retry, circuit breaker, backup, restore, disaster recovery e testes de carga.

Entrega: RTO/RPO definidos, restore automatizado, caos controlado e evidência de recuperação.

#### `team/frontend-commercial`
Responsável: product designer/engenheiro frontend.

Escopo: landing, pricing, onboarding, login, dashboard, acessibilidade e conversão.

Entrega: experiência comercial completa, responsiva, acessível e mensurável.

#### `team/quality-release`
Responsável: release engineer.

Escopo: CI, gates, E2E, smoke, security scan, checklist de beta e lançamento.

Entrega: pipeline que bloqueia regressões, evidências de release e rollback de um comando.

## Critério para dizer que o produto está pronto

O produto só será considerado pronto quando uma empresa nova conseguir entrar, conectar WhatsApp, configurar regras, receber um briefing, autorizar uma ação, acompanhar sua execução, pagar o plano e recuperar-se de uma falha sem intervenção manual do time técnico.

O diferencial de mercado será a combinação de autonomia com prova: cada ação do JARVIS deve ser útil, explicável, autorizada, reversível quando possível e auditável.
