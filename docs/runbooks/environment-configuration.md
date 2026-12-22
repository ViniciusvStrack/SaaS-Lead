# Configuração segura de ambientes

Este runbook define como validar configuração sem imprimir valores sensíveis.
O arquivo `.env.example` contém apenas placeholders e defaults locais; nunca
copie credenciais reais para Git, tickets, logs ou artefatos de build.

## Requisitos por serviço

| Serviço | Obrigatórias |
| --- | --- |
| API | `NODE_ENV`, `DATABASE_URL`, `REDIS_URL`, `META_GRAPH_API_VERSION`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN`, `BILLING_PROVIDER`, `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_API_URL`, `MERCADOPAGO_BACK_URL`, `MERCADOPAGO_WEBHOOK_SECRET`, `MERCADOPAGO_PLAN_IDS_JSON` |
| Worker | `NODE_ENV`, `DATABASE_URL`, `REDIS_URL`, as mesmas credenciais Meta/Mercado Pago usadas para processar eventos |
| Web | `NODE_ENV`, `API_BASE_URL`; em deploy, `API_BASE_URL` deve ser HTTPS e apontar para a API do mesmo ambiente |
| Banco/Redis | URLs fornecidas pelo secret manager/plataforma, com menor privilégio e rede privada quando disponível |

## Validação

Depois de carregar o ambiente, execute:

```bash
pnpm config:check
pnpm config:check:staging
pnpm config:check:production
```

Use somente o comando correspondente ao ambiente. O verificador informa apenas
nomes de variáveis ausentes ou inválidas; nunca imprime seus valores.

## Staging e produção

1. Cadastre valores distintos no secret manager da plataforma.
2. Remova todos os placeholders `SET_*`, `CHANGE_ME`, `YOUR_*` e URLs de exemplo.
3. Use `NODE_ENV=production` no staging e produção hospedados, mantendo secrets
   e bancos separados.
4. Confirme `MERCADOPAGO_PLAN_IDS_JSON` como JSON válido do ambiente correto.
5. Execute o verificador antes de migrations e novamente no release gate.
6. Registre somente o SHA, horário e resultado `valid`; nunca os valores.

Se uma variável obrigatória estiver ausente, o processo deve falhar fechado. Não
adicione fallback de produção para segredo, banco, Redis ou webhook.
