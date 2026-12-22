# Plano de entrega por blocos

Este documento define o fluxo de trabalho para concluir o SaaS Lead sem misturar grandes áreas de risco.

## Regra de branches

- `feat/mvp-implementation`: integração atual e histórico já existente.
- `block/<nome>`: branch de entrega de cada bloco grande.
- `feat/<bloco>-<tarefa>`: opcional para uma tarefa que precise isolamento adicional.
- Cada bloco termina com typecheck, lint, testes, diff review e Pull Request.
- Nenhum merge automático; a integração no branch principal acontece após revisão.

## Blocos planejados

### 1. JARVIS em produção — `block/jarvis-production`

- Persistir e listar tarefas, confirmações, calendário e auditoria.
- Relatório diário com dados reais e métricas operacionais.
- Telefonia: chamadas, comandos, transcrição e histórico persistente.
- Centro de comando com estados de erro, loading, aprovação e atualização em tempo real.
- Testes de contrato, isolamento por organização e smoke operacional.

### 2. WhatsApp em produção — `block/whatsapp-production`

- Fechar conexão da Meta e validação de credenciais.
- Ingestão idempotente de mensagens e eventos de status.
- Normalização de mídia e mensagens não textuais.
- Outbound aprovado, fila, retry e reconciliação de entrega.
- Tela de conexão, saúde do canal e runbook de incidentes.

### 3. Billing em produção — `block/billing-production`

- Assinaturas Mercado Pago com planos reais.
- Idempotência, replay protection e ordenação de webhooks.
- Entitlements e limites por plano.
- Checkout web, estados de pagamento e recuperação de erro.
- Testes de isolamento, segurança e reconciliação financeira.

### 4. Auth e RBAC — `block/auth-rbac-production`

- Sessão/cookie de produção, login, logout e expiração.
- Membership e role atualizados sem identidade forjada por headers.
- Guards por organização e permissão sensível.
- Recuperação de conta e mensagens de erro seguras.
- Matriz RBAC e testes negativos completos.

### 5. Frontend comercial — `block/frontend-launch`

- Landing page, pricing, login e onboarding conectados.
- Dashboard e JARVIS responsivos e acessíveis.
- Estados vazios, loading, erro e sucesso em todas as telas críticas.
- SEO, termos, privacidade e CTA comercial.
- Testes de navegação e auditoria visual.

### 6. Qualidade e lançamento — `block/quality-release`

- Smoke HTTP completo sem depender de dados fictícios.
- CI com typecheck, lint, testes e build.
- Observabilidade, health/readiness e logs seguros.
- Backup, restore, rollback e runbooks.
- Checklist de beta, staging e release final.

## Ordem de execução

1. JARVIS em produção.
2. WhatsApp em produção.
3. Billing em produção.
4. Auth e RBAC.
5. Frontend comercial.
6. Qualidade e lançamento.

Cada bloco será dividido em tarefas grandes, mas cada tarefa deve ter arquivos reservados, commit próprio e validação antes da próxima.
