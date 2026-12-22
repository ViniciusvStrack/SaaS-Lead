# Deploy de staging e produção

## Estado atual

O Blueprint em `infra/deploy/render.yaml` é uma declaração revisável, não evidência de um ambiente criado. `infra/deploy/staging.contract.json` permanece como `DECLARED_NOT_PROVISIONED` e `productionApproved: false` até que credenciais, domínio e orçamento sejam fornecidos e os gates abaixo tenham evidência real.

## Arquitetura escolhida

Render Blueprint com web, API, worker, PostgreSQL e Key Value gerenciados. TLS termina na plataforma; segredos entram como variáveis `sync: false`; banco e cache aceitam apenas rede privada. Deploy automático fica desligado. Os planos pagos mínimos evitam suspensão de serviços durante o beta.

## Primeiro provisionamento

1. Validar o Blueprint com Render CLI 2.7 ou superior.
2. Criar um projeto de staging apontando para `infra/deploy/render.yaml`.
3. Preencher no painel as variáveis `sync: false` do Blueprint. A API e o worker exigem `META_GRAPH_API_VERSION`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN`, `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_BACK_URL`, `MERCADOPAGO_WEBHOOK_SECRET` e `MERCADOPAGO_PLAN_IDS_JSON`; a web exige `API_BASE_URL`. Nunca coloque valores reais em Git ou logs. `BILLING_PROVIDER` e `MERCADOPAGO_API_URL` já têm defaults não secretos no Blueprint.
4. Antes de sincronizar, conectar os handlers restantes de sugestão e envio e concluir a emissão de sessões pelo login por e-mail. As filas `webhook.normalize`, `conversation.analyze` e `opportunity.detect` já consomem BullMQ e persistem seus resultados no PostgreSQL. A API e a página de oportunidades leem registros reais para uma sessão válida e ativa; a tela de login ainda não emite essa sessão. A detecção é agendada para quatro horas após uma mensagem comercial recebida e confirma no banco se ainda falta resposta. A análise ativa é determinística e local, sem transmitir conversas a terceiros; ativar um provider externo exige configuração e revisão de privacidade explícitas. Produção continua bloqueada até todas as filas terem handlers e dead-letter validados.
5. Sincronizar o Blueprint e observar o `preDeployCommand` de migrations.
6. Validar `/health` (liveness) e `/health/ready` (readiness com PostgreSQL e Redis), depois executar `pnpm test:system` com providers fake.

## Release versionado

1. CI deve passar em commit imutável.
2. Fazer backup e registrar timestamp/identificador.
3. Executar migrations compatíveis com a versão anterior.
4. Implantar API e worker; aguardar `GET /health/ready` retornar HTTP 200 com `database: true` e `redis: true`. Implantar web por último.
5. Executar smoke de login, webhook, isolamento e ciclo crítico.
6. Registrar versão, responsável, evidências e decisão de liberar.

## Rollback

Reimplantar o último commit saudável. Nunca reverta migration destrutiva automaticamente: use migration corretiva compatível. Se houver risco de integridade, coloque a API em manutenção, restaure em banco isolado e siga `backup-restore.md`.

## Gates obrigatórios

- Restore real medido e verificado.
- Isolamento negativo em API, worker, export e cache.
- Worker consumindo filas persistentes e dead-letter.
- Alertas entregues a uma pessoa responsável.
- Smoke Meta com conta de teste real e sem dados de cliente.
- Revisão de secrets, LGPD e contratos.
- Beta de 3–5 empresas concluído.

Falha em qualquer gate mantém `productionApproved: false`.

## Checklist de release

Antes de habilitar um deploy manual no Render, anexe ao registro de release:

- SHA imutável e resultado verde do workflow `CI`;
- saída de `render blueprints validate infra/deploy/render.yaml`;
- URL da API com `GET /health` e `GET /health/ready` verificados;
- confirmação de migrations aplicadas e backup identificado;
- confirmação de que nenhum segredo aparece no diff, artefato ou log;
- decisão explícita de rollback e responsável pelo plantão.
