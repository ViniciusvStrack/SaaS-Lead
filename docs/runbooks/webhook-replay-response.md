# Runbook: replay e duplicidade de webhook

## Gatilhos

Acione para `externalId` repetido, assinatura fora da janela temporal, fila de
replay crescente ou status regressivo.

## Contenção

1. Pause o consumidor, preserve a inbox e registre a janela UTC.
2. Separe eventos aceitos, duplicados, inválidos e desconhecidos por contagem e
   tenant; não exporte payload bruto para logs.
3. Rejeite assinatura inválida, timestamp fora da janela e tenant não resolvido.
4. Ative o kill switch quando houver efeito externo duplicado.

## Diagnóstico

Confirme assinatura, timestamp, event ID, `organizationId` e correlation ID.
Verifique deduplicação persistente, monotonicidade de estados, revalidação do
tenant pelo worker e efeitos externos já executados por chave idempotente.

## Replay aprovado

1. Gere lista explícita de IDs, motivo, owner e limite de eventos.
2. Faça dry-run em clone/staging e confirme zero duplicidade.
3. Reprocesse em lotes pequenos, com backoff e dead-letter.
4. Após cada lote, reconcilie inbox, saída, auditoria e status por organização.
5. Pare no primeiro tenant mismatch, efeito duplicado ou erro de assinatura.

## Saída

Eventos inválidos permanecem rejeitados; eventos legítimos são processados uma
vez; nenhum status regride ou cruza tenant; efeitos externos estão reconciliados.
Anexe apenas contagens, IDs, hashes, timestamps e comandos sem PII.
