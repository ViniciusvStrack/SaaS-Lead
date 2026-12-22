# Relações tenant-scoped no banco

## Decisão

Entidades pertencentes a uma organização devem referenciar entidades relacionadas
pela chave composta `(organizationId, id)`, e não apenas pelo `id` global.

Isso transforma o PostgreSQL em uma segunda barreira de isolamento: mesmo que um
controller, worker ou script administrativo envie um ID válido de outra empresa,
a relação não será criada.

## Relações protegidas

- WhatsApp number → WhatsApp account
- Webhook event → WhatsApp number
- Conversation → contact e WhatsApp number
- AI analysis → conversation
- Opportunity → conversation
- Opportunity event → opportunity
- Consent record → contact
- AI suggestion → opportunity
- Outbound message → conversation e opportunity
- Policy decision → outbound message
- Outbound message event → outbound message
- Message → conversation

Os IDs simples continuam como chaves primárias para preservar compatibilidade
com APIs e referências externas. Índices únicos compostos `(id, organizationId)`
existem para permitir as foreign keys tenant-scoped.

## Migração segura

A migração executa uma verificação de inconsistência antes de criar os índices e
foreign keys. Se qualquer relação existente cruzar organizações, ela falha com
erro explícito e não aplica a alteração silenciosamente. O procedimento correto
é corrigir os dados, investigar o incidente e executar a migração novamente.

Para `OutboundMessage.opportunityId`, a relação usa `RESTRICT`: não é seguro usar
`SET NULL` em uma foreign key composta quando `organizationId` é obrigatório,
pois isso poderia apagar o contexto do tenant.

## Limites

Essas constraints não substituem autorização HTTP, filtros de tenant em queries
ou testes cross-tenant. Elas são defesa em profundidade para impedir corrupção
relacional no banco e reduzir o impacto de regressões futuras.
