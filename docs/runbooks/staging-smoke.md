# Staging smoke seguro

Este smoke valida somente contratos HTTP de um staging já provisionado. Ele não cria contas, não solicita login mágico, não inicia checkout, não envia WhatsApp e não conclui exclusões de privacidade.

## Variáveis opt-in

Defina as variáveis apenas no processo local do executor, nunca em commits, logs compartilhados ou screenshots:

- `SMOKE_API_BASE_URL`: URL HTTPS da API de staging.
- `SMOKE_SESSION_COOKIE`: valor da sessão de uma conta de teste dedicada.
- `SMOKE_PRIVACY_SUBJECT_ID`: sujeito sintético para o export de privacidade.
- `SMOKE_PRIVACY_REQUEST_KEY`: chave única para a solicitação sintética de privacidade.

Sem `SMOKE_API_BASE_URL`, todos os checks HTTP são pulados com mensagem segura. Sem `SMOKE_SESSION_COOKIE`, os checks autenticados são pulados. Os checks de privacidade exigem ainda os identificadores sintéticos correspondentes.

Este arquivo cobre somente a API. A validação de páginas web é complementar e
fica descrita em `release-command.md`; `skipped` não representa aprovação.

## Execução

```powershell
pnpm test:system -- tests/system/staging-smoke.spec.ts
```

O resultado `skipped` significa que o ambiente não foi configurado; não significa aprovação de staging. Para aprovação, execute com todos os pré-requisitos e anexe saída, SHA, timestamp e URL do ambiente ao registro de release.

## Cobertura e limites

O arquivo `tests/system/staging-smoke.spec.ts` cobre:

- `/health` e `/health/ready`;
- sessão autenticada em `/auth/session`;
- contexto de tenant em `/organizations/current`;
- `/subscriptions/current` e `/subscriptions/usage`;
- export de privacidade sem mutação;
- criação de solicitação de exclusão sem confirmação de conclusão.

O teste nunca imprime o cookie, o corpo completo de respostas ou segredos. A solicitação de exclusão é deliberadamente não destrutiva: a confirmação `CONFIRM` não é enviada.

## Decisão GO/NO-GO

O resultado `skipped` nunca é aprovação. Declare **GO de staging** somente com
todos os checks HTTP e autenticados executados, `/health/ready` em 200 com banco
e Redis, isolamento negativo comprovado e nenhum segredo ou PII exposto. Sem
serviços, credenciais de teste ou evidência do SHA, a decisão é **NO-GO**.

## Critérios de falha

Falhe o release se health não responder 200, se readiness não responder 200 no
ambiente saudável, se a sessão não autenticar, se houver credencial/PII proibida
ou quebra de isolamento. `skipped` por falta de configuração é diagnóstico local,
mas `NO-GO` em staging; readiness 503 é bloqueio operacional.
