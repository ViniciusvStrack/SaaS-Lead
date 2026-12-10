# Runbook — Billing (Assinaturas e Cobrança Mercado Pago)

## Visão Geral

O módulo de billing gerencia assinaturas via Mercado Pago, incluindo criação, webhooks de status, uso e entitlements de plano.

## Arquitetura

- **API**: `POST /subscriptions` — cria assinatura
- **API**: `GET /subscriptions/current` — consulta assinatura atual
- **API**: `GET /subscriptions/usage` — consulta uso do ciclo atual
- **API**: `POST /subscriptions/authorize` — autoriza ação baseada em entitlements
- **Webhook**: `POST /subscriptions/webhook` — recebe eventos do Mercado Pago
- **Proxy Web**: `POST /api/billing/subscribe` — proxy para criação de assinatura
- **Proxy Web**: `GET /api/billing/usage` — proxy para consulta de uso
- **Proxy Web**: `POST /api/billing/authorize` — proxy para autorização

## Estados da Assinatura

| Status | Descrição |
|--------|-----------|
| `PENDING` | Aguardando pagamento inicial |
| `ACTIVE` | Assinatura ativa |
| `PAST_DUE` | Pagamento em atraso |
| `CANCELED` | Cancelada |
| `INCOMPLETE` | Incompleta (aguardando ação do usuário) |

## Entitlements por Plano

Os planos definem limites de uso via `commercialPolicies` e `pricingConfig`. Exemplos:

```json
{
  "Essencial": {
    "outbound.send": 100,
    "opportunity.create": 50,
    "ai.analysis": 1000
  },
  "Profissional": {
    "outbound.send": 1000,
    "opportunity.create": 500,
    "ai.analysis": 10000
  },
  "Performance": {
    "outbound.send": 5000,
    "opportunity.create": 2000,
    "ai.analysis": 50000
  },
  "Jarvis": {
    "outbound.send": -1, // ilimitado
    "opportunity.create": -1,
    "ai.analysis": -1
  }
}
```

## Comandos Operacionais

### Verificar assinatura de uma organização

```bash
curl -H "Cookie: saas_lead_session=<token>" \
  http://localhost:3001/api/subscriptions/current
```

### Verificar uso da organização

```bash
curl -H "Cookie: saas_lead_session=<token>" \
  http://localhost:3001/subscriptions/usage
```

### Verificar entitlement para uma ação

```bash
curl -X POST -H "Cookie: saas_lead_session=<token>" \
  -H "Content-Type: application/json" \
  -d '{"action": "outbound.send"}' \
  http://localhost:3001/subscriptions/authorize
```

## Solução de Problemas Comuns

### Problema: Assinatura não é criada após pagamento

**Causa possível**: Webhook do Mercado Pago não foi processado.

**Solução**:
1. Verificar se o webhook está configurado no Mercado Pago dashboard
2. Verificar se o endpoint `POST /subscriptions/webhook` está acessível
3. Verificar logs do webhook: `SELECT * FROM billing_events WHERE status = 'PENDING';`
4. Verificar se a assinatura existe: `SELECT * FROM subscriptions WHERE external_account_id = '<external-id>';`

### Problema: Limite de uso atingido

**Causa possível**: A organização atingiu o limite do plano atual.

**Solução**:
1. Verificar uso atual: `GET /subscriptions/usage`
2. Verificar limites do plano: `GET /subscriptions/current`
3. Fazer upgrade do plano ou aguardar renovação do ciclo

### Problema: Webhook do Mercado Pago não é processado

**Causa possível**: Assinatura inválida ou endpoint não acessível.

**Solução**:
1. Verificar se `META_APP_SECRET` está configurado corretamente
2. Verificar se o endpoint está acessível externamente
3. Verificar logs: `SELECT * FROM billing_events WHERE status != 'PROCESSED';`

## Arquivos Relacionados

- `apps/api/src/modules/subscriptions/mercadopago.provider.ts` — Provedor Mercado Pago
- `apps/api/src/modules/subscriptions/subscription-entitlement.service.ts` — Serviço de entitlements
- `apps/api/src/modules/subscriptions/subscriptions.controller.ts` — Controller de assinaturas
- `apps/api/src/modules/subscriptions/prisma-subscription.store.ts` — Store Prisma
- `apps/api/src/modules/subscriptions/prisma-subscription.store.ts` — Store de eventos
