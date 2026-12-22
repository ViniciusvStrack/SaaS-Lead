# Centro operacional de suporte beta

Este runbook define como o suporte investiga uma organização durante o beta sem
acessar conteúdo de conversas, exportar PII ou executar ações destrutivas. O
suporte trabalha com identificadores fornecidos pelo sistema, estado agregado e
evidências redigidas.

## Princípios e limites

- Todo atendimento começa com autenticação do operador e confirmação do escopo
  da organização pelo canal administrativo aprovado.
- Diagnóstico é somente leitura. Não excluir dados, revogar usuários, alterar plano,
  reenviar webhook, não reprocessar fila ou não disparar mensagens a partir deste
  procedimento.
- Nunca copiar para tickets: nome, e-mail, telefone, mensagem, prompt, payload,
  cookie, token, credencial, endereço IP completo ou `organizationId` não
  redigido.
- Evidências devem conter somente `caseId`, horário UTC, ambiente, versão/SHA,
  correlation ID, estado agregado, classe de erro e contagens sem conteúdo.
- Se o escopo do tenant não puder ser comprovado, interromper o diagnóstico e
  escalar; não tentar descobrir a organização por dados aproximados.

## Diagnóstico seguro de tenant

1. Abrir um caso com `caseId` aleatório e registrar ambiente, horário UTC e
   operador. Não usar e-mail, telefone ou nome da empresa como identificador do
   caso.
2. Confirmar que o operador possui permissão de suporte e que o solicitante foi
   validado pelo canal comercial. Registrar apenas `verified=true/false`.
3. Consultar o estado agregado da organização no painel autorizado: plano,
   estado da assinatura, quotas consumidas, filas pendentes, última atividade
   sanitizada e estado de integrações. Não abrir mensagens ou payloads.
4. Comparar o resultado com `/health` e `/health/ready`, usando o
   `correlationId` da consulta. Registrar apenas dependências `up`, `down` ou
   `timeout`.
5. Se houver suspeita de cross-tenant, parar imediatamente, preservar somente
   os identificadores redigidos e seguir [`cross-tenant-incident.md`](./cross-tenant-incident.md).

## Status de integração

Para cada integração, registrar uma linha agregada:

| Integração | Estados permitidos | Evidência segura |
| --- | --- | --- |
| Meta/WhatsApp | `connected`, `degraded`, `disconnected`, `blocked` | assinatura válida, último evento relativo, fila e DLQ em contagem |
| Mercado Pago | `active`, `pending`, `past_due`, `unknown` | estado normalizado, última reconciliação e classe de erro |
| OpenAI/worker | `healthy`, `degraded`, `paused`, `unknown` | provider habilitado, latência agregada e classe de falha |
| Redis/filas | `healthy`, `degraded`, `blocked` | readiness, profundidade da fila e idade máxima |

Não registrar tokens, IDs externos, números de telefone, corpos de webhook,
conteúdo gerado ou stack traces. Um estado `unknown` exige escalonamento, não
uma tentativa manual de alteração.

## Exportação de evidências redigidas

1. Gerar a evidência pelo mecanismo aprovado para o `caseId`; não fazer
   consultas ad hoc nem exportar tabelas inteiras.
2. Aplicar redaction antes de salvar: remover segredos, cookies, tokens,
   credenciais, e-mails, telefones, conteúdo e identificadores de tenant.
3. Limitar a evidência a eventos agregados, contagens, classes de erro,
   correlation IDs e timestamps UTC. Definir expiração curta e acesso mínimo.
4. Revisar a evidência por outro operador antes de anexar ao ticket. Se houver
   qualquer PII ou segredo, descartar o arquivo e repetir a exportação segura.
5. Registrar somente `caseId`, hash do artefato, tamanho, expiração e revisor;
   não registrar o conteúdo do artefato no ticket.

## Escalonamento

- **Severidade 1:** suspeita de cross-tenant, segredo exposto, envio indevido,
  exclusão indevida ou indisponibilidade ampla. Pausar o fluxo afetado de forma
  segura, preservar evidência redigida e acionar segurança/plantão imediatamente.
- **Severidade 2:** integração degradada, DLQ crescente, falhas repetidas de
  billing ou onboarding bloqueado para múltiplas organizações. Acionar
  engenharia e anexar somente o diagnóstico agregado.
- **Severidade 3:** erro isolado reproduzível sem risco de dados. Abrir ticket
  com passos sanitizados, versão, ambiente, correlation ID e resultado esperado.

Escalonar sempre que não houver certeza sobre tenant, autorização, impacto ou
segurança. O suporte não deve contornar rate limits, kill switches, legal holds
ou gates de release.

## Critérios de encerramento

- O estado foi confirmado sem acessar PII ou conteúdo.
- A evidência passou por revisão e expira automaticamente.
- O ticket contém causa/classe, impacto agregado, correlation ID, versão e ação
  recomendada, sem segredo ou identificador direto.
- Qualquer ação de produção ficou com a equipe autorizada e possui aprovação,
  trilha de auditoria e plano de rollback.

## Referências

- [`observability-ops.md`](./observability-ops.md)
- [`privacy-requests.md`](./privacy-requests.md)
- [`credential-revocation.md`](./credential-revocation.md)
- [`beta-executive-checklist.md`](./beta-executive-checklist.md)
