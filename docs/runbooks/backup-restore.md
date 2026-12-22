# Backup e restauração

## Objetivo

Restaurar dados de uma janela conhecida, preservar isolamento e comprovar integridade antes de liberar o serviço.

## Procedimento

1. Declare incidente, congele escritas e registre o ponto de recuperação aprovado.
2. Restaure o backup em ambiente isolado, nunca diretamente sobre produção.
3. Aplique migrações até a versão da aplicação e valide contagens por organização, constraints, solicitações de privacidade e trilhas de auditoria.
4. Verifique uma amostra por IDs, sem exportar conteúdo sensível para logs.
5. Promova o ambiente restaurado somente após aprovação de engenharia e responsável de negócio.
6. Reabra escritas, monitore erros e reconcilie eventos recebidos após o ponto restaurado por chave idempotente.

## Critérios e evidência

O exercício passa quando RPO/RTO contratados são medidos, checks de integridade passam e nenhuma organização acessa dados de outra. Guarde timestamps, hashes, versões e aprovações.

## Decisão GO/NO-GO

**GO** exige backup identificável, checksum verificado, restore em ambiente
isolado concluído, RPO/RTO medidos, migrations compatíveis, smoke aprovado e
aprovação de engenharia e negócio. **NO-GO** se o alvo for produção, houver
qualquer falha de integridade/isolamento, checksum ausente ou restore não
reproduzível. O procedimento não autoriza sobrescrever produção.

## Verificação automatizada não destrutiva

O script abaixo valida que o arquivo é um backup PostgreSQL legível (`pg_restore --list`) e, se `TEST_DATABASE_URL` estiver configurada, faz apenas uma consulta de identidade/readiness. Ele não restaura, altera ou remove dados:

```powershell
$env:BACKUP_FILE = "C:\backups\saas-lead.dump"
node scripts/backup-restore-check.mjs verify
```

O comando nunca imprime URLs, credenciais, payloads ou dados de negócio. `TEST_DATABASE_URL` deve apontar para uma base temporária/test/staging; ambientes com nome de produção são recusados.

## Restore controlado em ambiente temporário

1. Crie uma base vazia e isolada, com nome contendo `test`, `staging`, `restore` ou `tmp`; nunca reutilize produção.
2. Confira que o alvo é diferente da origem e registre proprietário, timestamp, RPO e RTO.
3. Execute o restore com confirmação explícita:

```powershell
$env:BACKUP_FILE = "C:\backups\saas-lead.dump"
$env:RESTORE_TARGET_DATABASE_URL = "postgresql://usuario:senha@localhost:5432/saas_lead_restore_tmp"
node scripts/backup-restore-check.mjs restore-check --confirm-temporary-target
```

O script bloqueia produção, exige o marcador de confirmação, usa `--no-owner/--no-privileges` e só atua no alvo temporário fornecido. A validação pós-restore consulta somente a identidade do banco; aplique migrations e execute os smoke tests separadamente. Não use `--clean`, `--create`, `TRUNCATE`, `DELETE` ou `DROP` neste procedimento.

## Comandos permitidos durante a auditoria

Antes de qualquer decisão de promoção, prefira comandos read-only: `pg_restore
--list`, `psql --command "SELECT current_database(), pg_is_in_recovery();"`,
`SELECT` de contagens agregadas por organização e comparação de checksums. Não
use `DROP`, `TRUNCATE`, `DELETE`, `--clean` ou `--create` no preflight. Nomeie o
alvo com `test`, `staging`, `restore` ou `tmp`; nomes `prod`, `primary` e `live`
são bloqueados automaticamente.

## Exercício

Em 2026-10-01 foi feita revisão tabletop do procedimento. Um teste completo não foi declarado: exige backup real e staging provisionado na etapa de entrega.
