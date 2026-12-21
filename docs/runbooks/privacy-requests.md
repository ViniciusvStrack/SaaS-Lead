# Runbook de solicitações de privacidade

Este runbook define a operação de exportação, exclusão e retenção de dados por organização. Ele é um contrato operacional: não autoriza bypass de autenticação, isolamento de tenant ou retenção legal.

## Fluxo

1. Validar identidade do solicitante, `organizationId`, escopo (`subjectType`/`subjectId`) e registrar uma `requestKey` idempotente.
2. Consultar `PrivacyRequest`. Uma mesma `requestKey` dentro da organização deve reutilizar a solicitação existente; nunca procurar por chave sem `organizationId`.
3. Para exportação, produzir somente dados do titular e remover conteúdo sensível de logs/auditoria. Entregar o resultado por canal aprovado, com expiração.
4. Para exclusão, colocar em `QUEUED`; verificar retenção legal antes de processar. Em caso de legal hold, manter `RETAINED_LEGAL_HOLD` e registrar o motivo sem dados do titular.
5. Processar apenas registros da organização e do titular. Ao concluir, marcar `COMPLETED` com `completedAt`; reprocessamento deve ser idempotente.
6. Confirmar o resultado ao solicitante sem incluir mensagens, tokens, telefone ou stack trace.

## Retenção e legal hold

- A política por organização é a fonte de verdade: `messageDays` (padrão 365) e `auditDays` (padrão 1825), com `policyVersion` versionada.
- O job calcula o cutoff em UTC e anonimiza somente registros expirados da organização solicitante.
- Registros com legal hold não são anonimizados nem excluídos até a liberação formal documentada.
- Nunca reduzir retenção para contornar uma solicitação; registrar a decisão e o responsável.

## Auditoria

Registrar, no mínimo, `organizationId`, ator (ou `system`), ação, `resourceId`, status, versão da política, timestamp e correlação. Não registrar `body`, `content`, `email`, `phone`, `payload`, `token` ou credenciais. A trilha de auditoria tem retenção própria (`auditDays`) e não deve ser apagada junto com os dados do titular sem avaliar obrigação legal.

## Rollback e falhas

- Se o job falhar antes da confirmação, manter a solicitação em estado reprocessável e não declarar conclusão.
- Se houver mistura de tenants, exclusão indevida, exportação incompleta ou exposição de PII, pausar o job, preservar evidências e acionar o responsável de plantão.
- Não restaurar dados anonimizados diretamente. Para falha de deploy, seguir [`backup-restore.md`](./backup-restore.md) e [`release-command.md`](./release-command.md), validar contagens por organização e reprocessar apenas solicitações idempotentes.
- Antes de retomar, executar o teste de contrato e obter aprovação operacional; qualquer legal hold permanece prioritário.

## Variáveis e pré-requisitos

Obrigatórias no ambiente da aplicação: `DATABASE_URL` e `REDIS_URL`. Para testes de integração, usar `TEST_DATABASE_URL` isolada. A política de retenção deve vir do banco (`RetentionPolicy`); não criar segredo ou dado real em arquivo de ambiente. `SMOKE_API_BASE_URL`/`SMOKE_WEB_BASE_URL` são opcionais e apenas habilitam smoke HTTP.

## Evidências e fechamento

Guardar o `requestKey`, `resourceId`, status final, `policyVersion`, cutoff, contagens por organização e referência da auditoria. O fechamento exige revisão humana quando houver legal hold, erro parcial, rollback ou qualquer exposição de PII.
