# Runbook: incidente de isolamento entre organizações

## Objetivo e severidade

Use quando uma organização puder ter visto, alterado ou recebido dados de outra.
Classifique como **SEV-0** até provar o contrário. Não corrija registros diretamente
durante a contenção.

## Contenção imediata

1. Abra o incidente com hora UTC, ambiente, descobridor e IDs técnicos. Não copie
   PII, tokens, mensagens ou payloads brutos para o ticket.
2. Acione segurança, engenharia e privacidade; preserve logs imutáveis, métricas
   e hashes antes de reiniciar serviços.
3. Ative o kill switch descrito em [jarvis-whatsapp-kill-switch.md](jarvis-whatsapp-kill-switch.md).
4. Pause exports, jobs e consumidores suspeitos; mantenha a API somente leitura
   se isso reduzir o impacto.
5. Revogue credenciais potencialmente expostas conforme [credential-revocation.md](credential-revocation.md).

## Investigação segura

- delimite janela temporal, serviços, organizações e tipos de dados;
- compare `organizationId`, actor, target, correlation ID e versão do deploy;
- procure o mesmo ID externo em mais de um tenant;
- valide cache keys, mensagens de fila, includes Prisma e webhooks;
- use cópia somente leitura e consultas tenant-scoped;
- não execute `UPDATE`, `DELETE` ou replay sem mudança aprovada e backup.

## Recuperação

1. Segurança decide se houve exposição, alteração ou falso positivo.
2. Para exposição, identifique titulares e acione privacidade/jurídico para LGPD.
3. Corrija em branch revisada, adicione teste cross-tenant e valide em clone.
4. Reconcilie por organização: contagens, ownership, filas, outbound, auditoria
   e exports.
5. Reative gradualmente: leitura, escrita, depois automações.

## Encerramento

Exija reprodução impossível, kill switch desativado com aprovação, credenciais
rotacionadas, auditoria íntegra, comunicação aplicável e postmortem com causa,
impacto, timeline e prevenção. Não apague logs, oculte o incidente ou restaure
backup diretamente em produção sem aprovação.
