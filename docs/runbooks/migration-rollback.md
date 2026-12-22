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

## Nomenclatura de ambiente e preflight somente leitura

Use exclusivamente `local`, `test`, `staging` ou `production` em
`ENVIRONMENT_NAME`. O preflight nunca executa down migration nem altera dados;
ele apenas abre uma transação `READ ONLY`, confirma a identidade do banco e a
versão do servidor e encerra com `ROLLBACK`.

```powershell
$env:ENVIRONMENT_NAME = "staging"
$env:ROLLBACK_DATABASE_URL = "postgresql://usuario:senha@localhost:5432/saas_lead_staging"
node scripts/migration-rollback-check.mjs --read-only
```

O comando recusa produção, nomes de banco com marcadores `prod`, `primary` ou
`live`, protocolos que não sejam PostgreSQL e nomes sem indicação de ambiente
temporário quando o ambiente não for `test` ou `staging`. URLs e credenciais
nunca são impressas.

## Procedimento

1. Congele deploys e mutações; capture health, filas e métricas.
2. Execute o preflight somente leitura e guarde sua saída como evidência.
3. Compare schema esperado, migrations aplicadas e constraints existentes.
4. Rode preflight tenant-scoped. Relação cross-tenant implica `ROLLBACK_BLOCKED`.
5. Faça rollback da aplicação sem remover constraints.
6. Valide boot, health/readiness, autenticação, queries críticas e isolamento A/B.
7. Reprocesse somente eventos idempotentes aprovados; mantenha outbound pausado.
8. Se incompatível, restaure o backup em ambiente isolado e promova após validação.

Qualquer falha de preflight, checksum, isolamento ou compatibilidade é
`NO-GO`; não tente contornar a validação com um alvo alternativo.

## Verificações pós-rollback

Confirme Prisma/schema, constraints compostas, contagens e ownership por tenant,
auditoria, privacidade, filas e webhooks. Não permita segredo ou payload sensível
nos artefatos.

## Encerramento

Exija evidências de RTO/RPO, versão, checksum, backup, testes, aprovação de
segurança e decisão definitiva. Sem prova de integridade, mantenha contenção e
escale como SEV-0.
