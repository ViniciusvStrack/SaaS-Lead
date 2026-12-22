# Testes JARVIS com banco de dados

Os testes de composição e API do JARVIS que inicializam `JarvisModule` são
opt-in. Sem `DATABASE_URL`, eles aparecem como `skipped` e não criam uma URL
local implícita nem tentam acessar um banco compartilhado.

Para executá-los contra uma base isolada:

```powershell
$env:DATABASE_URL = "postgresql://usuario:senha@localhost:5432/saas_lead_test"
pnpm --filter @saas-lead/api test -- jarvis.controller.spec.ts jarvis-runtime.integration.spec.ts
```

Quando `DATABASE_URL` estiver definida, os testes são obrigatórios. Falhas de
conexão, migração, DI ou consultas não são convertidas em `skip` e fazem a
suíte falhar. A ausência da variável é a única condição que desativa essa
suíte.

Os testes unitários que não inicializam o módulo com persistência continuam
executáveis sem banco.
