# Relatório técnico de release — RELEASE-REPORT-010

**Data do relatório:** 2026-12-22
**Branch avaliada:** `codex/security-billing-rbac`
**SHA avaliado:** `ab605fae1277551132609d9456cb43867ea0e1e4`
**Decisão atual:** `NO-GO` para staging/produção até os bloqueios deste documento serem resolvidos.

## Escopo e integridade

Este relatório consolida as evidências locais disponíveis para a preparação do release. A branch contém os commits abaixo em histórico linear, sem marcadores de conflito detectados na auditoria de integração.

Há alterações externas não incluídas neste release e preservadas no workspace:

- `apps/web/next-env.d.ts`
- `SaaS-Lead-integration/`

Esses caminhos não foram alterados, adicionados ou validados como parte deste relatório.

## Commits publicados na linha de release

Os commits abaixo estão presentes na linha avaliada, em ordem decrescente de recência:

| Commit | Entrega |
|---|---|
| `755dbad` | Resiliência do inbound WhatsApp: estados, retry e métricas bounded |
| `ab605fa` | Testes JARVIS com banco opt-in e sem fallback local implícito |
| `5df8124` | Alinhamento das fixtures recentes de contratos da API |
| `498a254` | Injeção de AuthorizationService nos testes JARVIS |
| `41f51f3` | Fixture de sessão expirada alinhada ao relógio de teste |
| `b7a3600` | Correção de bloqueador no proxy de aceite de convite |
| `5632a98` | Dashboard JARVIS conectado às operações reais |
| `4ba852e` | Contratos E2E de privacidade e isolamento tenant |
| `81a30ab` | Respostas públicas de erro da API padronizadas |
| `a102285` | Métricas de billing alinhadas aos entitlements |
| `8a66c17` | Priorização e confirmações obrigatórias do JARVIS |
| `67c3432` | Centro operacional de suporte beta |
| `8dc1504` | Estados comerciais do dashboard e acessibilidade |
| `39d3a00` | Métricas de produto tenant-safe |
| `59e5a18` | Contratos públicos da API |
| `6f44fb8` | Runbooks de staging e critérios GO/NO-GO |
| `1335279` | Contrato operacional Meta/WhatsApp sandbox |
| `5759de5` | Preflight read-only de rollback de banco |
| `a9bafdc` | Gates de CI e secret scan |
| `9cd389d` | Alinhamento de runbooks de staging e rollback |
| `efe6b8d` | Checklist executivo de beta |
| `aaabedb` | Contratos de observabilidade, alertas e DLQ |
| `5988bbf` | Registro da validação opt-in de staging |
| `3c384b7` | Verificação segura de backup/restore |
| `9c1e764` | Correções dos builds de produção |
| `e81d4d5` | Hardening dos proxies de convites |
| `4d057a8` | Integrações PostgreSQL/Redis opt-in |
| `3cef6a4` | Controles fail-closed de custo e uso |
| `460bca7` | Validação e documentação de ambiente |
| `773c917` | Acessibilidade comercial da web |
| `fba9b6e` | Recuperação e shutdown do worker |
| `267839a` | Smoke seguro de staging |
| `1da4e3b` | Correção do typecheck dos serviços de auditoria |
| `cf68c21` | Suíte de regressão de segurança |
| `5e88014` | Guardrails de banco, migrações e seeds |
| `e5238c4` | Readiness, timeout e correlação |
| `5e279a2` | Isolamento tenant-safe do worker |
| `8e1d290`, `377b0f4` | Proxies web seguros |
| `b50c392` | Proteção contra replay de webhooks |
| `af282d0` | Privacidade, exclusão e legal hold |
| `82e50f0` | Rate limiting por tenant/sessão/IP |
| `2f1ad10` | Redaction de auditoria |
| `4a35007` | Runbooks operacionais de segurança |

## Gates aprovados

- API, web e worker typecheck: aprovados nas rodadas reportadas.
- Builds de API, web, worker e database: aprovados; última validação reportou 10/10 tarefas.
- Testes web: 68/68 aprovados.
- Smoke local: 5 testes aprovados; skips foram seguros e registrados.
- Contratos Meta/Mercado Pago: 14/14 aprovados sem credenciais reais.
- Worker retry/recovery/shutdown: 29 testes determinísticos aprovados.
- Testes de segurança direcionados: 30/30 aprovados na auditoria de integração.
- Contratos de API: 6 testes aprovados.
- WhatsApp inbound reliability: 8/8 aprovados.
- `git diff --check`: aprovado nos commits reportados.
- Secret scan e validação estrutural de scripts/workflows: aprovados localmente.
- API: 51 arquivos passaram; 221 testes passaram e 7 foram pulados por integrações opt-in sem ambiente.
- JARVIS database tests: agora pulados sem `DATABASE_URL` e executáveis quando o ambiente é fornecido.
- A linha local contém 9 commits ainda não publicados em `origin/feat/mvp-implementation`.

## Bloqueios de ambiente

O resultado local não comprova staging provisionado:

- `config:check:staging`: bloqueado por variáveis obrigatórias ausentes;
- smoke autenticado: pulado por ausência de URLs/sessão/credenciais de staging;
- PostgreSQL e Redis reais: não validados;
- Meta/WhatsApp sandbox real: não validado;
- Mercado Pago sandbox/live: não validado;
- restore cronometrado de backup: não executado;
- CI completo com Node 24: ainda precisa ser confirmado no GitHub;
- beta com empresas reais: não iniciado.

O workspace também contém alterações não relacionadas e não incluídas neste relatório:

- `apps/web/next-env.d.ts` (modificado);
- `SaaS-Lead-integration/` (não versionado e preservado).

> Não use valores sintéticos para converter esses bloqueios em aprovação. O estado permanece `NO-GO` até cada evidência ser produzida no mesmo SHA.

## Instruções exatas para staging

Execute em um checkout limpo do SHA acima, usando Node `>=24 <25` e pnpm `11.22.0`. Cadastre valores somente no secret manager de staging.

```powershell
git checkout ab605fae1277551132609d9456cb43867ea0e1e4
pnpm install --frozen-lockfile
pnpm config:check:staging
pnpm lint
pnpm typecheck
pnpm build
pnpm test
pnpm test:system
git diff --check
```

Depois de provisionar os serviços, defina somente URLs HTTPS de staging e execute o smoke:

```powershell
$env:SMOKE_WEB_BASE_URL = "https://<web-staging-confirmado>"
$env:SMOKE_API_BASE_URL = "https://<api-staging-confirmada>"
pnpm test:system -- tests/system/staging-smoke.spec.ts
```

O gate só pode ser `GO` quando não houver `skipped` obrigatório e `/health` e `/health/ready` passarem com PostgreSQL e Redis saudáveis. Anexe ao release: SHA, executor, timestamp, saída sanitizada, backup/restore e evidências Meta/Mercado Pago.

Para rollback, siga [`release-command.md`](release-command.md), [`backup-restore.md`](backup-restore.md) e [`migration-rollback.md`](migration-rollback.md). Para o beta, siga [`beta-executive-checklist.md`](beta-executive-checklist.md).

## Critério de encerramento

Este relatório pode ser atualizado para `GO` somente após revisão humana dos gates, aprovação de segurança/privacidade/negócio e execução real em staging. Enquanto qualquer bloqueio permanecer sem evidência, mantenha `productionApproved=false`.

