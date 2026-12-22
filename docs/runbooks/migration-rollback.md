# Runbook: rollback de migração de banco

## Princípio

Migrações de segurança são forward-only por padrão. O rollback preferido é da
aplicação, mantendo constraints novas. Nunca execute down migration destrutiva
sem plano aprovado, backup verificável e janela de manutenção.

## Pré-requisitos

- incidente/release ID e owner nomeado;
- backup completo, checksum e restauração testada em clone;
- versão anterior compatível com o schema atual;
- migration checksum e decisão de rollback;
- kill switch para impedir escritas sensíveis.

## Procedimento

1. Congele deploys e mutações; capture health, filas e métricas.
2. Compare schema esperado, migrations aplicadas e constraints existentes.
3. Rode preflight tenant-scoped. Relação cross-tenant implica `ROLLBACK_BLOCKED`.
4. Faça rollback da aplicação sem remover constraints.
5. Valide boot, health/readiness, autenticação, queries críticas e isolamento A/B.
6. Reprocesse somente eventos idempotentes aprovados; mantenha outbound pausado.
7. Se incompatível, restaure o backup em ambiente isolado e promova após validação.

## Verificações pós-rollback

Confirme Prisma/schema, constraints compostas, contagens e ownership por tenant,
auditoria, privacidade, filas e webhooks. Não permita segredo ou payload sensível
nos artefatos.

## Encerramento

Exija evidências de RTO/RPO, versão, checksum, backup, testes, aprovação de
segurança e decisão definitiva. Sem prova de integridade, mantenha contenção e
escale como SEV-0.
