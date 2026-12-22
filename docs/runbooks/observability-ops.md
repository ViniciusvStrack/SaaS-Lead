# Contrato operacional de observabilidade

Este runbook define o mínimo necessário para operar a API, o web e o worker sem
expor PII, segredos ou identificadores de tenant. O contrato versionado está em
`infra/monitoring/observability.contract.json`; mudanças nele exigem revisão de
segurança e atualização dos testes do contrato.

## Checklist de instalação

- [ ] O coletor recebe logs estruturados JSON com `timestamp`, `level`, `service`,
  `environment`, `message` e `correlationId`.
- [ ] Redaction ocorre antes do sink; payloads HTTP, cookies, tokens, e-mails,
  telefones, `organizationId` e `userId` não são enviados.
- [ ] Métricas usam somente dimensões de cardinalidade limitada definidas no contrato.
- [ ] `/health` e `/health/ready` têm alerta para dependência indisponível.
- [ ] Existem alertas para 5xx, rejeições de rate-limit e crescimento de DLQ.
- [ ] O canal de alerta tem plantonista, severidade, link do deploy e correlation ID.
- [ ] O coletor de produção tem retenção configurada e acesso mínimo necessário.

## Operação de incidentes

1. Confirmar o alerta no painel e registrar horário, ambiente, SHA e correlation ID.
2. Verificar `/health/ready` e a métrica afetada sem copiar dados de requisição.
3. Para DLQ, pausar o consumidor somente se houver risco de duplicação ou corrupção.
4. Inspecionar apenas `queue`, `jobId`, `attempts`, `failureClass` e idade; nunca
   baixar payloads, stack traces ou headers para o canal de alerta.
5. Reprocessar somente com aprovação, lote limitado e idempotência preservada.
6. Encerrar o alerta após a métrica estabilizar e anexar evidência sanitizada.

## Critérios de aceite

- Alertas críticos chegam em até cinco minutos.
- Um alerta contém contexto suficiente para investigação sem PII ou segredo.
- Aumentos de DLQ geram alerta mesmo quando a API permanece saudável.
- Métricas podem ser agregadas por serviço, rota, fila e status sem revelar tenants.
- O teste `tests/system/observability-ops-contract.spec.ts` passa no CI.
