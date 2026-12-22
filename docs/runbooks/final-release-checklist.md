# Checklist final de configuração e aprovação de produção

Este checklist é o gate operacional antes de declarar o SaaS Lead aprovado para produção. Cada item precisa de evidência anexada ao registro do release: SHA imutável, responsável, data/hora e link ou saída do comando. Um item sem evidência permanece pendente.

## Decisão de release

- [ ] `productionApproved` permanece `false` até todos os gates obrigatórios abaixo estarem comprovados.
- [ ] Release identificado por SHA imutável; branch de release protegida e CI verde.
- [ ] Responsável pelo deploy e responsável pelo plantão registrados.
- [ ] Janela de mudança, comunicação e plano de rollback registrados.

## Configuração obrigatória

### API e worker

- [ ] `DATABASE_URL`: PostgreSQL de produção, com TLS/rede privada e usuário de menor privilégio.
- [ ] `REDIS_URL`: Redis/Key Value de produção, com autenticação e rede privada.
- [ ] `META_GRAPH_API_VERSION`: versão pinada e suportada.
- [ ] `META_APP_SECRET`: secret real, armazenado somente no secret manager.
- [ ] `META_WEBHOOK_VERIFY_TOKEN`: token real, não reutilizado em staging.
- [ ] `MERCADOPAGO_ACCESS_TOKEN`: credencial do ambiente correto (live, não test).
- [ ] `MERCADOPAGO_API_URL`: endpoint esperado, sem override acidental de staging.
- [ ] `MERCADOPAGO_BACK_URL`: URL HTTPS pública e pertencente ao ambiente de produção.
- [ ] `MERCADOPAGO_WEBHOOK_SECRET`: secret real e distinto de staging.
- [ ] `MERCADOPAGO_PLAN_IDS_JSON`: JSON válido contendo todos os planos comercializados e IDs live.
- [ ] `BILLING_PROVIDER`: provider explicitamente escolhido e compatível com as credenciais.
- [ ] `NODE_ENV=production` e `API_PORT`/portas definidos pela plataforma.

### Web

- [ ] `API_BASE_URL`: URL HTTPS da API de produção, sem trailing path incorreto.
- [ ] Domínio, TLS, cookies seguros e SameSite verificados no navegador.
- [ ] Nenhum secret, token ou URL privada aparece no bundle público, logs, artefatos ou `.env` versionado.

### Plataforma

- [ ] Render Blueprint validado e sincronizado sem placeholders.
- [ ] Serviços web, API, worker, PostgreSQL e cache estão provisionados e saudáveis.
- [ ] Migrations rodam no `preDeployCommand` com sucesso e são compatíveis com a versão anterior.
- [ ] Segredos possuem rotação/documentação e acesso restrito ao serviço necessário.

## Gates obrigatórios de validação

- [ ] `pnpm install --frozen-lockfile` executa em checkout limpo.
- [ ] `pnpm lint` passa.
- [ ] `pnpm typecheck` passa com a versão de Node suportada pelo projeto.
- [ ] `pnpm test` e `pnpm test:system` passam; testes dependentes de banco/cache usam serviços reais de staging.
- [ ] `git diff --check` passa no SHA de release.
- [ ] `GET /health` retorna HTTP 200 sem depender de banco/cache.
- [ ] `GET /health/ready` retorna HTTP 200 com `database: true` e `redis: true`.
- [ ] Login cria sessão segura; sessão expirada e acesso sem sessão retornam 401.
- [ ] Isolamento negativo confirma que uma organização não lê ou altera dados de outra em API, worker, exportação e cache.
- [ ] Onboarding, dashboard, configurações e conexão WhatsApp passam no smoke desktop e mobile.
- [ ] Webhook Meta valida challenge/assinatura, é idempotente e não persiste eventos sem mensagem quando aplicável.
- [ ] Webhook Mercado Pago valida assinatura/janela temporal, deduplica e tolera entrega duplicada ou fora de ordem.
- [ ] Ciclo de billing passa: plano → checkout → retorno → webhook → assinatura/entitlement atualizado.
- [ ] Worker consome filas persistentes, falhas vão para dead-letter e retry não duplica efeitos.
- [ ] Logs, métricas e alertas chegam ao canal/pessoa de plantão sem expor PII ou secrets.
- [ ] Backup foi criado antes da mudança e restore foi executado em ambiente isolado com tempo medido.
- [ ] Smoke Meta/Mercado Pago usa contas de teste controladas e nenhum dado de cliente.
- [ ] Revisão de segurança, privacidade/LGPD e contratos foi registrada.
- [ ] Beta controlado de 3–5 empresas concluiu o ciclo crítico sem incidente aberto P0/P1.

## Smoke test mínimo pós-deploy

Registrar horário, ambiente, executor e evidência de cada passo:

1. Abrir a landing e iniciar onboarding.
2. Autenticar com usuário de teste e confirmar cookie de sessão `HttpOnly`/`Secure`.
3. Criar/selecionar uma organização e confirmar isolamento com um segundo usuário/tenant.
4. Conectar uma conta WhatsApp de teste e receber uma mensagem controlada.
5. Confirmar persistência, processamento do worker, sugestão/oportunidade e ausência de duplicação.
6. Aprovar/enviar uma mensagem de teste somente com confirmação e verificar reconciliação de status.
7. Criar checkout Mercado Pago de teste/live conforme o ambiente e confirmar retorno seguro.
8. Entregar webhook de assinatura duplicado e fora de ordem; confirmar idempotência e estado final correto.
9. Confirmar `/health`, `/health/ready`, logs sem secrets e alertas esperados.

## Critérios de rollback

Iniciar rollback ou colocar o serviço em manutenção se ocorrer qualquer um destes eventos:

- perda de dados, mistura entre tenants ou autorização indevida;
- webhook ou worker duplicando cobrança, envio ou alteração de estado;
- `/health/ready` indisponível de forma sustentada após o período acordado;
- falha de login, checkout, recebimento Meta ou fluxo crítico do cliente;
- exposição de secret/PII, erro de configuração ou incidente P0/P1;
- migration incompatível ou restore sem evidência de sucesso.

Procedimento:

1. Registrar incidente, horário, SHA ativo e responsável.
2. Pausar ações de escrita/worker se houver risco de integridade.
3. Reimplantar o último SHA saudável e verificar `/health`/`/health/ready`.
4. Nunca reverter migration destrutiva automaticamente; aplicar migration corretiva compatível.
5. Se necessário, restaurar backup em banco isolado seguindo `backup-restore.md`.
6. Reexecutar smoke tests, comunicar o resultado e manter `productionApproved=false` até revisão.

## Impedimentos atuais para aprovação

Com base nas evidências locais disponíveis, não declarar produção aprovada enquanto não houver comprovação de:

- staging/Render realmente provisionado;
- todas as variáveis acima cadastradas com valores válidos e sem placeholders;
- Node na faixa suportada e CI completo verde;
- PostgreSQL/Redis reais, migrations e `/health/ready` validados;
- restore de backup medido;
- smoke real de Meta, Mercado Pago, filas/dead-letter e isolamento multi-tenant;
- alertas, plantão, revisão de segurança/LGPD e beta controlado concluídos.

**Decisão:** `productionApproved=false` até que todos os impedimentos sejam anexados ao registro do release e revisados por uma pessoa responsável.
