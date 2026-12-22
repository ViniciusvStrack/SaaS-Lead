# Runbook: kill switch do JARVIS e WhatsApp

## Objetivo

Parar ações autônomas, chamadas, outbound e ingestão WhatsApp sem apagar estado.
O bloqueio deve ser reversível, auditado e aplicável por tenant ou globalmente.

## Níveis

1. **Tenant:** pausa uma organização.
2. **Produto:** pausa automações, mantendo leitura e operação manual.
3. **Global:** bloqueia JARVIS, WhatsApp outbound/inbound e workers sensíveis.

## Contenção

1. Registre nível, motivo, operador e hora UTC.
2. Bloqueie mutações, chamadas, envios e jobs; não descarte a fila.
3. Pause consumidores de forma graciosa e marque jobs como retidos.
4. Preserve confirmações, auditoria, IDs idempotentes e métricas.
5. Se houver credencial, execute [credential-revocation.md](credential-revocation.md).
6. Notifique suporte e tenants afetados sem revelar dados de outras empresas.

## Verificação

- mutações e webhooks são bloqueados ou retidos;
- leituras continuam tenant-scoped;
- não existem retries contornando o bloqueio;
- custo, fila, chamadas e mensagens deixam de crescer;
- o evento aparece na auditoria sem segredo ou PII excessiva.

## Reativação

Exija teste em staging/clone, correção revisada, credenciais válidas, fila
reconciliada e aprovação de segurança. Reative em ordem: leitura, tenant canário,
escrita manual, JARVIS assistido e automação global. Monitore duplicidade, custo,
latência e cross-tenant denial.

## Encerramento

Feche somente com evidência de que o bloqueio funcionou, a causa foi corrigida,
jobs retidos foram reconciliados sem duplicar efeitos e o owner aprovou a retirada.
