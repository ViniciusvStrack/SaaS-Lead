# Security regression suite

Esta suíte define os invariantes mínimos do bloco `security-tenant-isolation`.
Os testes são deliberadamente independentes da infraestrutura: eles exercitam a
matriz de autorização e contratos de isolamento sem criar dados reais, para
rodarem rapidamente em cada commit.

## Cobertura

- RBAC para `OWNER`, `ADMIN` e `AGENT`.
- Tenant derivado da sessão, nunca de header, body ou query.
- Sessões expiradas bloqueadas antes de ações sensíveis.
- Isolamento de `list`, `update` e `delete`.
- Bloqueio de `billing.manage`, `whatsapp.manage`, `jarvis.operate` e
  `organization.update` para papéis sem permissão.
- Mesmo `OWNER` não pode acessar recurso de outro tenant.
- Falha segura quando o recurso ou contexto não existe.

## Camadas seguintes obrigatórias

Esta suíte não substitui os testes de contrato HTTP e banco. Cada endpoint
tenant-aware deve adicionar casos para:

1. cookie ausente, expirado, revogado e duplicado;
2. `x-organization-id`, `x-user-id` e `x-role` forjados;
3. `organizationId` divergente em body e query;
4. leitura, criação, atualização e remoção com IDs de outra organização;
5. `OWNER` de A tentando operar dados de B;
6. concorrência, replay e idempotência de ações sensíveis;
7. ausência de vazamento de PII, tokens ou existência de registros.

## Gate de segurança

Uma falha nesta suíte bloqueia a revisão do bloco. Testes que exigem PostgreSQL,
Redis, Meta ou Mercado Pago devem permanecer em suítes de integração separadas,
com fixtures de pelo menos duas organizações e limpeza garantida.
