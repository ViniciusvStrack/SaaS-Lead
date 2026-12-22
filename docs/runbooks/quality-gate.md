# Quality Gate

O workflow `Quality Gate` executa gates determinísticos em pull requests sem
precisar de secrets, banco de dados, Redis ou qualquer serviço externo.

Ele executa os comandos já definidos no monorepo:

```text
pnpm install --frozen-lockfile --ignore-scripts
pnpm --filter <pacote> typecheck
pnpm --filter <pacote> test
git diff --check
```

O gate é complementar ao workflow `CI`: a validação completa continua sendo
responsável por lint, build, migrações e testes de integração. Typecheck e testes
unitários são executados em matriz por pacote para localizar rapidamente a falha.
O job fornece apenas uma `DATABASE_URL` local fictícia porque a configuração do
Prisma exige uma URL sintaticamente válida; nenhuma conexão é aberta e nenhuma
credencial deve ser adicionada a este workflow. O scan básico falha quando um
valor com formato de credencial aparece em arquivo rastreado, ignorando exemplos
e documentação.

## Gates de pull request

- `package-typecheck`: typecheck isolado de cada pacote publicado/aplicação.
- `directed-tests`: testes unitários de cada pacote sem Docker.
- `repository-gates`: `git diff --check` e scan de credenciais.
- `CI`: lint, build, migrações, integração e smoke system completos.

Um gate verde não substitui a aprovação humana nem prova que credenciais reais
foram configuradas. Ele impede que um release avance com falhas mecânicas
conhecidas.

## Contrato de staging

O workflow não acessa staging nem usa segredos. Após o provisionamento, valide o
manifesto e os endpoints nesta ordem:

```text
render blueprints validate infra/deploy/render.yaml
curl.exe -f https://<api>/health
curl.exe -f https://<api>/health/ready
```

`/health` confirma que o processo está vivo. `/health/ready` só retorna sucesso quando
PostgreSQL e Redis estão acessíveis. O checklist de variáveis obrigatórias e de
release está em `docs/runbooks/deploy.md`.
