# Comando de release e smoke pós-deploy

Este procedimento é o gate final para um ambiente já provisionado. Ele não cria
infraestrutura, não usa credenciais do repositório e não aprova produção sozinho.

## Execução

Com Node 24 e pnpm 11.22.0, defina somente URLs de staging no ambiente local:

```powershell
$env:SMOKE_WEB_BASE_URL = "https://staging.example.com"
$env:SMOKE_API_BASE_URL = "https://api-staging.example.com"
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm test:system
git diff --check
```

O smoke HTTP verifica `/`, `/site`, `/login`, `/onboarding`, `/health` e
`/health/ready`. Sem as duas variáveis, os checks HTTP ficam pulados para que a
suíte local permaneça determinística; em staging elas são obrigatórias.

## Evidência obrigatória

- SHA imutável e saída completa dos comandos acima.
- `/health` HTTP 200.
- `/health/ready` HTTP 200 com banco e Redis saudáveis.
- Login, isolamento entre dois tenants, onboarding, WhatsApp e billing testados
  com contas de teste.
- Backup e restore cronometrados, alertas recebidos e rollback ensaiado.
- Aprovação explícita de engenharia, segurança, privacidade e negócio.

Qualquer item pendente mantém `productionApproved: false`. Consulte
`final-release-checklist.md` para o checklist completo.
