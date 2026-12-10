# Runbook — WhatsApp (Conexão e Status)

## Visão Geral

O módulo WhatsApp gerencia a conexão de contas e números da Meta WhatsApp Business API, incluindo sincronização de números e processamento de webhooks de entrega.

## Arquitetura

- **API**: `GET/POST /whatsapp/connections` — Gerencia conexões WhatsApp
- **API**: `POST /whatsapp/connections/:id/disconnect` — Desconecta uma conta
- **API**: `POST /whatsapp/connections/:id/reactivate` — Reativa uma conta
- **Webhook**: `POST /webhooks/meta` — Recebe eventos de entrega da Meta
- **Proxy Web**: `GET/POST /api/whatsapp/connections` — Proxy para conexões

## Modelos de Dados

### WhatsAppAccount
Representa uma conta do WhatsApp Business vinculada a uma organização.

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | UUID | Identificador único |
| organizationId | UUID | ID da organização |
| externalAccountId | String | ID externo da conta Meta |
| credentialReference | String | Referência ao token de acesso |
| status | String | Status da conta (ACTIVE, INACTIVE, SUSPENDED) |

### WhatsAppNumber
Representa um número de telefone vinculado a uma conta.

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | UUID | Identificador único |
| organizationId | UUID | ID da organização |
| accountId | UUID | ID da conta WhatsApp |
| externalNumberId | String | ID externo do número |
| displayNumber | String | Número de telefone formatado |
| status | String | Status do número (ACTIVE, INACTIVE) |

## Comandos Operacionais

### Listar conexões WhatsApp de uma organização

```bash
curl -H "Cookie: saas_lead_session=<token>" \
  http://localhost:3001/api/whatsapp/connections
```

### Conectar uma nova conta WhatsApp

```bash
curl -X POST -H "Cookie: saas_lead_session=<token>" \
  -H "Content-Type: application/json" \
  -d '{"redirectUri": "https://seu-dominio.com/callback"}' \
  http://localhost:3001/api/whatsapp/connections/connect
```

### Desconectar uma conta WhatsApp

```bash
curl -X POST -H "Cookie: saas_lead_session=<token>" \
  http://localhost:3001/api/whatsapp/connections/:id/disconnect
```

### Reativar uma conta WhatsApp

```bash
curl -X POST -H "Cookie: saas_lead_session=<token>" \
  http://localhost:3001/api/whatsapp/connections/:id/reactivate
```

## Solução de Problemas Comuns

### Problema: Conexão WhatsApp não é estabelecida

**Causa possível**: Token de acesso inválido ou expirado.

**Solução**:
1. Verificar se o `credentialReference` na tabela `WhatsAppAccount` está correto
2. Verificar se o token de acesso da Meta não expirou
3. Verificar se a conta WhatsApp Business está ativa no dashboard da Meta

### Problema: Webhook de entrega não é recebido

**Causa possível**: Endpoint não acessível ou assinatura inválida.

**Solução**:
1. Verificar se o endpoint `POST /webhooks/meta` está acessível externamente
2. Verificar se o `META_WEBHOOK_VERIFY_TOKEN` está configurado corretamente
3. Verificar logs: `SELECT * FROM webhook_events WHERE status != 'PROCESSED';`

### Problema: Número não aparece na lista

**Causa possível**: O número não está sincronizado com a Meta.

**Solução**:
1. Verificar se o número está ativo na conta WhatsApp Business
2. Verificar se o número está vinculado à organização correta
3. Sincronizar novamente os números da conta

## Arquivos Relacionados

- `apps/api/src/modules/whatsapp/whatsapp.controller.ts` — Controller de conexões
- `apps/api/src/modules/whatsapp/whatsapp.module.ts` — Módulo WhatsApp
- `apps/api/src/modules/whatsapp/meta-capabilities.ts` — Capacidades Meta
- `apps/web/src/app/api/whatsapp/connections/route.ts` — Proxy web de conexões
