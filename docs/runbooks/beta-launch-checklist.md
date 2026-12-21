# Checklist operacional de lançamento beta

Este checklist organiza um beta controlado de 3–5 empresas de um único nicho.
Ele descreve gates e evidências necessárias; não afirma que staging, Render,
credenciais, banco, Redis, alertas ou plantão já estejam provisionados.

## Registro do lançamento

- [ ] Nicho, 3–5 empresas convidadas e critérios de saída definidos.
- [ ] SHA imutável, ambiente-alvo, janela e responsável pelo deploy registrados.
- [ ] Responsável pelo plantão, canal de incidentes e contato de cada beta
      definidos.
- [ ] `productionApproved=false` enquanto houver qualquer gate pendente.

## Pré-requisitos de plataforma e configuração

- [ ] Staging/ambiente-alvo foi provisionado e sua URL foi verificada por uma
      pessoa responsável; se não, parar aqui.
- [ ] API, web, worker, PostgreSQL e Redis/Key Value estão acessíveis e
      saudáveis; não assumir que o Blueprint criou serviços.
- [ ] `DATABASE_URL`, `REDIS_URL`, `API_BASE_URL`, `NODE_ENV` e portas foram
      cadastrados no ambiente, sem placeholders.
- [ ] `META_GRAPH_API_VERSION`, `META_APP_SECRET` e
      `META_WEBHOOK_VERIFY_TOKEN` foram fornecidos pelo Meta e armazenados no
      secret manager.
- [ ] `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_BACK_URL`,
      `MERCADOPAGO_WEBHOOK_SECRET` e `MERCADOPAGO_PLAN_IDS_JSON` pertencem ao
      ambiente correto; `BILLING_PROVIDER=mercadopago` e
      `MERCADOPAGO_API_URL` foram conferidos.
- [ ] Nenhum segredo aparece em Git, diff, bundle, artefato ou log.
- [ ] Backup foi identificado antes de migrations; restore isolado foi
      executado e teve duração registrada.

## Gates técnicos

- [ ] `pnpm install --frozen-lockfile` passou com Node 24 e pnpm 11.22.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:system` e
      `git diff --check` passaram; falhas preexistentes ficam registradas e
      bloqueiam o gate correspondente.
- [ ] Migrations compatíveis foram aplicadas e registradas.
- [ ] `/health` retorna 200 sem depender de banco/cache.
- [ ] `/health/ready` retorna 200 com `database: true` e `redis: true`.
- [ ] Login, cookie seguro, expiração de sessão e isolamento negativo entre
      dois tenants foram verificados.
- [ ] Webhook Meta, filas persistentes, retry/dead-letter e idempotência foram
      testados com conta controlada.
- [ ] Checkout/webhook Mercado Pago foi testado no ambiente correto, sem
      cobrança inesperada.

## Execução do beta

- [ ] Cada empresa concluiu onboarding e conectou somente um número de teste ou
      autorizado.
- [ ] Uma mensagem controlada percorreu persistência, worker, oportunidade,
      sugestão e auditoria sem duplicação.
- [ ] Envio outbound exige aprovação humana; status foi reconciliado.
- [ ] Feedback semanal, custo por cliente, oportunidades e follow-ups serão
      registrados sem expor PII desnecessária.
- [ ] Não há incidente P0/P1 aberto; falsos positivos e falhas de fluxo têm
      responsável e prazo.

## Decisão e rollback

- [ ] Engenharia, segurança, privacidade e negócio revisaram as evidências.
- [ ] Decisão registrada: `betaApproved=true` somente após todos os gates; caso
      contrário, manter `betaApproved=false`.

Acione rollback/manutenção por mistura entre tenants, envio/cobrança duplicados,
perda de dados, readiness sustentadamente indisponível, falha de login/WhatsApp/
billing, exposição de segredo/PII ou migration incompatível. Registre SHA,
horário e responsável; pause escrita/worker quando necessário; reimplante o
último SHA saudável; valide health/readiness e repita o smoke. Nunca reverta
migration destrutiva automaticamente. Use `backup-restore.md` para restauração
isolada e não reaprovar até nova revisão.

## Evidências e saída

Anexe ao registro do beta o SHA, saídas dos comandos, URLs verificadas,
identificador do backup/restore, resultados do smoke, alertas recebidos,
incidentes, feedback agregado e decisão assinada. Ausência de evidência mantém
o gate pendente; não converter placeholders em alegações de prontidão.
