# Contrato de privacidade da API

`GET /privacy/export/:subjectId` exige sessão e exporta somente o tenant da sessão. `POST /privacy/deletions` cria uma solicitação; `GET /privacy/deletions/:id` consulta e `POST /privacy/deletions/:id/complete` conclui. Exclusão exige `OWNER` ou `ADMIN`.

`requestKey` é idempotente por organização. Estados: `QUEUED -> COMPLETED`; `legalHoldReason` inicia `RETAINED_LEGAL_HOLD` e impede conclusão. Auditoria persistente registra somente ação, recurso, tenant, ator e status, sem dados pessoais ou segredos.
