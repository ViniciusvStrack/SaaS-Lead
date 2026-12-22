# Runbook: revogação e rotação de credenciais

## Escopo

Abrange sessões, Mercado Pago, Meta/WhatsApp, OpenAI, Redis, banco, webhooks e
chaves internas. Contenha o uso indevido sem destruir evidências.

## Procedimento

1. Registre nome lógico, ambiente, owner e hora UTC; nunca registre o valor.
2. Identifique dependências e janela de uso; preserve somente fingerprint/hash.
3. Revogue primeiro no provedor. Se não houver revogação, desabilite a conta e
   aplique denylist temporária.
4. Ative o kill switch relacionado antes de emitir o substituto.
5. Gere novo segredo no cofre, com escopo mínimo, expiração e owner.
6. Atualize o ambiente por rollout controlado; não use `.env` versionado, issue
   ou chat para transportar segredos.
7. Valide conectividade, HMAC, tenant routing e ausência do segredo antigo nos
   logs. Reative somente o fluxo necessário.

## Verificações por integração

- **Sessão:** revogue tokens e confirme `401` após logout.
- **Meta/WhatsApp:** pause ingestão/outbound, troque token e rejeite assinatura antiga.
- **Mercado Pago:** pause checkout/webhook se necessário e reconcilie sem replay cego.
- **OpenAI:** pause jobs, troque chave e confirme limite de custo.
- **Banco/Redis:** troque usuário/URL, restrinja rede e não imprima URL completa.

## Saída e rollback

O segredo antigo deve estar revogado, o novo testado, sem valores em logs, com
owner e evidência registrados. Se a rotação quebrar o serviço, não reative o
segredo antigo automaticamente: emita uma terceira credencial ou exija aprovação
de segurança para reativação excepcional e curta.
