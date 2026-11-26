# Auditoria de prontidão do MVP

**Data:** 2026-11-24  
**Escopo:** scripts, CI, variáveis de ambiente, deploy e runbooks. Nenhum código de produção foi alterado.

## Veredito

O MVP ainda não está pronto para produção. O repositório tem gates automatizados úteis, mas existem bloqueadores operacionais e de produto que precisam de evidência antes do lançamento.

## Bloqueadores reais

1. **Ambiente de staging não provisionado.** `infra/deploy/staging.contract.json` permanece declarado como `DECLARED_NOT_PROVISIONED` e `productionApproved: false`, conforme `docs/runbooks/deploy.md`. O Blueprint sozinho não prova que API, web, worker, PostgreSQL e Redis existem e estão saudáveis.
2. **Sessão de login não fechada.** O runbook de deploy registra que a tela de login ainda não emite uma sessão válida. Isso bloqueia o smoke test autenticado e a operação real do dashboard.
3. **Segredos de runtime incompletos no Render.** `packages/config/src/env.schema.ts` exige Meta, Mercado Pago e `MERCADOPAGO_BACK_URL`, mas `infra/deploy/render.yaml` declara apenas parte das variáveis da API/worker. Antes do deploy, cadastrar explicitamente todas as variáveis obrigatórias e validar sem placeholders.
4. **Integrações críticas sem evidência real.** O runbook exige smoke com conta Meta de teste, isolamento negativo, filas persistentes/dead-letter, restore verificado, alertas e beta de 3–5 empresas. Nenhuma dessas evidências está representada por um artefato de release neste repositório.
5. **Compatibilidade local não está no engine suportado.** O projeto exige Node `>=24 <25`; a validação executada neste ambiente encontrou Node `26.13.0`. CI usa Node 24, mas a validação local deve ser repetida com Node 24.12.0 antes de aceitar um release.

## Gates e comandos de validação

Executar com Node 24.12.0, pnpm 11.22.0 e um `.env` real de staging (nunca commitar segredos):

```powershell
corepack enable
pnpm install --frozen-lockfile
pnpm db:migrate:deploy
pnpm db:migrate:test
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:system
git diff --check
```

Para validar o manifesto de deploy:

```powershell
render blueprints validate infra/deploy/render.yaml
```

Para o smoke de ambiente provisionado:

```powershell
curl.exe -f https://<api>/health/live
curl.exe -f https://<api>/health/ready
pnpm test:system
```

## Evidências observadas nesta auditoria

- `git diff --check`: passou.
- `pnpm typecheck`: iniciou, mas a máquina está fora do engine suportado; a execução não deve ser considerada gate aprovado até repetir com Node 24.
- `pnpm lint`: executado sem erro reportado pelo comando local.
- CI (`.github/workflows/ci.yml`) cobre migrations, lint, typecheck, testes, build e smoke system com PostgreSQL/Redis de serviço.
- Quality Gate (`.github/workflows/quality-gate.yml`) cobre typecheck e testes isolados, mas não substitui o CI completo nem os testes de integração.

## Próximos passos na ordem correta

1. Fixar Node 24.12.0 localmente e repetir todos os gates acima.
2. Provisionar staging e preencher todas as variáveis obrigatórias sem placeholders.
3. Fechar o fluxo de login/sessão e executar smoke autenticado de tenant, billing e dashboard.
4. Validar Meta/Mercado Pago com contas de teste, idempotência de webhooks e filas/dead-letter.
5. Executar e registrar restore de backup, alertas e isolamento negativo entre duas organizações.
6. Rodar beta controlado com 3–5 empresas; somente depois alterar `productionApproved` e habilitar deploy automático.

## Fora do escopo

Não foram alterados `.ai-coordination/**`, `SaaS-Lead-integration/**`, código de produção, CI ou configurações de ambiente.
