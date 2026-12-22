# Contrato E2E de privacidade

Este contrato define os comportamentos mínimos verificáveis dos endpoints e serviços de privacidade. A suíte correspondente está em `apps/api/test/privacy/privacy-e2e.contract.spec.ts`.

## Regras obrigatórias

- Toda operação exige um contexto de sessão válido e usa `organizationId` do contexto; identificadores enviados pelo cliente não podem ampliar o tenant.
- Exportações retornam somente registros do tenant e do sujeito solicitado. Segredos, conteúdo operacional e dados de outro tenant não podem aparecer.
- Exclusões exigem `OWNER` ou `ADMIN`, uma solicitação existente no tenant e a confirmação literal `CONFIRM` para serem concluídas.
- `requestKey` é idempotente dentro da organização. Repetições não criam uma segunda solicitação nem trocam o sujeito original.
- Uma solicitação com `legalHoldReason` fica em `RETAINED_LEGAL_HOLD` e não pode ser concluída, mesmo com confirmação.
- Auditoria registra ação, recurso, tenant, ator e status, mas nunca sujeito, contato, conteúdo, token ou segredo.
- Um request de outro tenant deve responder como inexistente, sem revelar sua existência.

## Estados e evidências

O fluxo normal é `QUEUED -> COMPLETED`. O fluxo sob retenção legal é `RETAINED_LEGAL_HOLD` e permanece retido. A suíte verifica autenticação/contexto, isolamento, confirmação explícita, idempotência, retenção legal e ausência de PII na auditoria.
