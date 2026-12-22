# STAGING-VALIDATION-007

## Resultado da execução

Validação executada de forma opt-in em 2026-12-22, usando somente o ambiente já disponível. Nenhum segredo, cookie, URL ou identificador foi solicitado, impresso ou persistido.

| Gate | Resultado |
|---|---|
| `pnpm config:check` | Bloqueado com segurança: ambiente sem variáveis obrigatórias configuradas |
| API typecheck | Passou |
| Web typecheck | Passou |
| Worker typecheck | Passou |
| Build monorepo | Passou: 10/10 tarefas |
| Staging smoke | 5 passaram, 8 pulados opt-in |

## Skips exatos

O `config:check` não prosseguiu porque o ambiente não forneceu valores para `NODE_ENV`, `DATABASE_URL`, `REDIS_URL`, `META_GRAPH_API_VERSION`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN`, `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_BACK_URL`, `MERCADOPAGO_WEBHOOK_SECRET` e `MERCADOPAGO_PLAN_IDS_JSON`. O validador exibiu apenas os nomes, sem valores.

O smoke test executou os checks de saúde/readiness sem credenciais. Os grupos autenticados e de privacidade foram pulados porque não estavam presentes, de forma conjunta, `SMOKE_API_BASE_URL`, `SMOKE_SESSION_COOKIE`, `SMOKE_PRIVACY_SUBJECT_ID` e `SMOKE_PRIVACY_REQUEST_KEY`.

## Próxima execução em staging

Para o gate de staging, qualquer `skipped` obrigatório ou `config:check:staging`
bloqueado é `NO-GO`; `skipped` só é aceitável no diagnóstico local.

Configure as variáveis no secret manager do ambiente de staging, sem colocá-las no Git, e execute:

```powershell
pnpm config:check:staging
pnpm typecheck
pnpm build
pnpm test:system -- tests/system/staging-smoke.spec.ts
```

O resultado desta execução é **NO-GO**, pois o ambiente não tinha as variáveis
obrigatórias nem os serviços/credenciais de staging. Uma nova execução só pode
ser marcada como **GO** quando `config:check:staging`, os checks autenticados e
`/health/ready` passarem no mesmo SHA, com evidência sanitizada anexada.

Não use valores sintéticos para declarar staging saudável. Integrações PostgreSQL, Redis, Meta e Mercado Pago só devem ser consideradas aprovadas após execução contra serviços de staging reais.
