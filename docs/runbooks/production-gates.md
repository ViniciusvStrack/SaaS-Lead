# Gates de produção e rollback

Este documento é o contrato mínimo para promover um SHA a staging ou produção.
O workflow `Quality Gate` deve estar verde antes do workflow completo `CI`.

## Variáveis por ambiente

Configure somente no secret manager da plataforma; nunca em commits, artefatos ou
logs. Cada ambiente deve possuir valores distintos para os secrets.

Antes dos demais gates, execute `pnpm config:check:production`. O comando falha
fechado para variáveis ausentes, placeholders, URLs inválidas ou JSON inválido e
não imprime valores sensíveis.

| Grupo | Variáveis obrigatórias | Verificação |
|---|---|---|
| Runtime | `NODE_ENV`, `API_PORT`, `API_BASE_URL` | valores sem placeholder e HTTPS público |
| Persistência | `DATABASE_URL`, `REDIS_URL` | menor privilégio, TLS/rede privada e conectividade |
| Meta | `META_GRAPH_API_VERSION`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN` | versão pinada e webhook de teste controlado |
| Billing | `BILLING_PROVIDER`, `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_API_URL`, `MERCADOPAGO_BACK_URL`, `MERCADOPAGO_WEBHOOK_SECRET`, `MERCADOPAGO_PLAN_IDS_JSON` | ambiente correto, JSON válido e assinatura verificada |
| Sessão | `SESSION_SECRET` ou equivalente configurado pelo runtime | rotação documentada e cookie seguro |

Antes do deploy, confirmar que nenhuma variável acima aparece no bundle, nos
logs ou em `git grep` fora de `.env.example`/documentação.

## Gate de release

1. Fixar o SHA e registrar executor, horário e janela de mudança.
2. Confirmar `Quality Gate` e `CI` verdes no mesmo SHA.
3. Aplicar migrations compatíveis; nunca usar comandos destrutivos automáticos.
4. Executar `/health` e `/health/ready`; registrar respostas sem dados sensíveis.
5. Executar smoke autenticado de login, tenant, WhatsApp, billing, worker e JARVIS.
6. Confirmar backup recente e restore testado em ambiente isolado.
7. Obter aprovação humana e manter `productionApproved=false` até anexar evidências.

### Decisão GO/NO-GO

`GO` exige configuração validada, CI e Quality Gate verdes no mesmo SHA,
`/health/ready` HTTP 200 com banco e Redis, smoke crítico completo,
backup/restore comprovados, alertas ativos e aprovação humana registrada.
Qualquer falha, teste obrigatório pulado, placeholder, segredo exposto ou
incidente P0/P1 aberto exige `NO-GO`.

## Rollback

Acionar rollback quando houver mistura entre tenants, autorização indevida,
duplicação de cobrança/envio, exposição de segredo/PII, migration incompatível,
ou indisponibilidade sustentada do fluxo crítico.

1. Registrar incidente, SHA ativo, sintomas e responsável.
2. Pausar consumidores/escritas somente quando houver risco de integridade.
3. Reimplantar o último SHA saudável; não fazer `push --force` nem apagar histórico.
4. Validar `/health`, `/health/ready` e o smoke mínimo.
5. Para schema incompatível, aplicar migration corretiva compatível; não reverter
   migration destrutiva automaticamente.
6. Restaurar backup em banco isolado se necessário e medir o tempo de recuperação.
7. Comunicar resultado, preservar evidências e reabrir o release somente após
   revisão de segurança, privacidade e dados.
