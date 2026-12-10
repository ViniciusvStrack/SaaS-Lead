# Runbook — Outbound (Aprovação e Envio de Mensagens)

## Visão Geral

O módulo de outbound gerencia a aprovação e envio de mensagens comerciais via WhatsApp. O fluxo completo é:

1. **Criação**: Usuário cria uma solicitação de envio via dashboard ou API
2. **Aprovação**: O outbound é aprovado com verificação de política e limites de plano
3. **Envio**: O worker processa a fila `message.send` e chama a Meta Cloud API
4. **Reconciliação**: Webhooks de status da Meta atualizam o status da mensagem

## Arquitetura

- **API**: `POST /outbound/approvals` — cria e aprova outbound messages
- **Worker**: `PrismaSendRuntime` — processa jobs da fila `message.send`
- **Fila**: BullMQ `message.send` com jobId determinístico
- **Meta**: Meta Cloud API para envio de mensagens
- **Reconciliação**: Webhook de status da Meta atualiza `OutboundMessageEvent`

## Estados do Outbound

| Status | Descrição | Próximo Estado Possível |
|--------|-----------|------------------------|
| `PENDING_APPROVAL` | Aguardando aprovação | `APPROVED`, `BLOCKED` |
| `APPROVED` | Aprovado, aguardando envio | `SENDING`, `BLOCKED` |
| `SENDING` | Em processo de envio | `SENT`, `BLOCKED` |
| `SENT` | Enviado para Meta | `DELIVERED`, `READ`, `FAILED`, `BLOCKED` |
| `DELIVERED` | Entregue ao destinatário | `READ`, `FAILED`, `BLOCKED` |
| `READ` | Lido pelo destinatário | `FAILED`, `BLOCKED` |
| `FAILED` | Falha no envio | `APPROVED` (retry) |
| `BLOCKED` | Bloqueado por política ou limite | `APPROVED` (re-aprovação) |

## Comandos Operacionais

### Verificar status de um outbound message

```bash
# Via API
curl -H "Cookie: saas_lead_session=<token>" \
  http://localhost:3001/api/outbound/<message-id>

# Via Prisma (direto no banco)
psql -d saas_lead -c "SELECT * FROM outbound_messages WHERE id = '<message-id>';"
```

### Ver eventos de reconciliação

```bash
psql -d saas_lead -c "SELECT * FROM outbound_message_events WHERE outbound_message_id = '<message-id>' ORDER BY occurred_at DESC;"
```

## Solução de Problemas Comuns

### Problema: Outbound fica preso em PENDING_APPROVAL

**Causa possível**: O contexto de aprovação não foi preenchido corretamente.

**Solução**:
1. Verificar se o contexto de consentimento está configurado na organização
2. Verificar se o template está aprovado (se aplicável)
3. Verificar se o cooldown não está ativo

### Problema: Outbound fica preso em SENDING

**Causa possível**: O worker não está processando a fila ou a Meta não respondeu.

**Solução**:
1. Verificar se o worker está rodando: `docker ps | grep worker`
2. Verificar logs do worker: `docker logs <worker-container>`
3. Verificar se a fila BullMQ tem jobs pendentes
4. Verificar se o Meta Access Token está válido

### Problema: Mensagem bloqueada por limite de plano

**Causa possível**: A organização atingiu o limite de envios do plano atual.

**Solução**:
1. Verificar o plano da organização: `GET /subscriptions/current`
2. Verificar o uso atual: `GET /subscriptions/usage`
3. Fazer upgrade do plano ou aguardar renovação do ciclo de cobrança

## Arquivos Relacionados

- `apps/api/src/modules/outbound/outbound-approval.service.ts` — Lógica de aprovação
- `apps/api/src/modules/outbound/prisma-send.runtime.ts` — Runtime de envio
- `apps/api/src/modules/outbound/meta-send.provider.ts` — Provedor Meta Cloud
- `apps/worker/src/processors/prisma-send.runtime.ts` — Runtime do worker
- `apps/worker/src/processors/meta-send.provider.ts` — Provider do worker
