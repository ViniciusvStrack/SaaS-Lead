# Runbook: sandbox operacional WhatsApp/Meta

Este procedimento valida a integração Meta em sandbox sem enviar mensagens para
clientes reais e sem alterar provider, billing ou credenciais de produção.

## Pré-condições

- [ ] Ambiente identificado como `staging` ou `sandbox`; produção é proibida.
- [ ] `META_ACCESS_TOKEN`, `META_APP_SECRET` e `META_VERIFY_TOKEN` vêm de um
      secret manager de sandbox e nunca são colados em tickets ou logs.
- [ ] O número de teste e a organização canária estão explicitamente associados.
- [ ] `TEST_DATABASE_URL` e `REDIS_URL` apontam para serviços isolados.
- [ ] `/health/ready`, correlation ID e alertas de DLQ estão operacionais.
- [ ] O kill switch tenant-scoped foi testado antes de habilitar ingestão.

## Cenário mínimo de validação

1. Registre SHA, ambiente, número de teste, organização canária e janela UTC.
2. Confirme o challenge Meta com o token de sandbox; uma assinatura inválida
   deve ser rejeitada sem persistência.
3. Envie uma mensagem de teste e confirme exatamente um evento para o tenant
   canário. Reenvie o mesmo payload e confirme deduplicação.
4. Envie um lote com duas mensagens e um status; confirme que cada item tem uma
   chave idempotente e que status não é descartado silenciosamente.
5. Reenvie um evento antigo e um futuro; ambos devem ser rejeitados antes de
   qualquer escrita.
6. Desconecte o consumidor ou simule erro transitório; confirme retry com
   backoff e DLQ somente após `maxAttempts`.
7. Acione o kill switch do tenant; confirme que novas mutações/envios ficam
   retidos, leituras continuam tenant-scoped e retries não contornam o bloqueio.
8. Reative apenas após reconciliar inbox, fila, DLQ, auditoria e contadores.

## Evidências obrigatórias

Anexe somente contagens, hashes de evento, timestamps, correlation IDs e SHA.
Não anexe payloads, telefones, nomes, cookies, tokens, headers ou stack traces.

- [ ] assinatura válida/inválida e resultado;
- [ ] duplicatas, replay rejeitado e lote parcial;
- [ ] organização canária e ausência de eventos em outro tenant;
- [ ] tentativas, backoff, DLQ e shutdown gracioso;
- [ ] kill switch aplicado e removido com aprovação;
- [ ] `/health/ready`, alertas e custo estabilizados.

## Critérios de abortar

Aborte imediatamente se houver tenant desconhecido aceito, efeito duplicado,
status regressivo, retry contornando kill switch, segredo em log ou qualquer
resposta upstream exposta. Preserve os eventos, pause o consumidor e siga
[`webhook-replay-response.md`](./webhook-replay-response.md).

## Encerramento

O sandbox só é aprovado quando todos os itens acima têm evidência, os testes
operacionais passam e o responsável de segurança registra `GO`. Credenciais de
sandbox devem ser revogadas ou rotacionadas ao final do exercício.
